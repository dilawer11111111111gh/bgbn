# Cut the user's character sheets into rig parts.
# Each sheet = 2 characters (left / right half). For each character we write:
#   <id>_head.png  (head circle + hat / hair, transparent)   <id>_body.png (torso / clothes, arms & legs removed)
#   and an entry in cast.json: head centre + radius, neck, shoulder L/R, hip L/R, ink colour + limb width, skin colour
# Arms and legs are thin ink lines in the source, so they are removed here and redrawn by the rig in any pose.
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC, OUT = sys.argv[1], sys.argv[2]
NAMES = {17: ['king', 'vizier'], 18: ['farmer', 'sheriff'], 19: ['ranger', 'medic'], 20: ['police', 'postman'], 21: ['smith', 'tinker'], 22: ['miner', 'guard']}
meta = {}
for n, names in NAMES.items():
    im = np.asarray(Image.open(f'{SRC}/{n}.webp').convert('RGB')).astype(np.int16); H, Wd, _ = im.shape
    bg = np.median(np.concatenate([im[:20].reshape(-1, 3), im[-20:].reshape(-1, 3)]), axis=0)
    fg = np.abs(im - bg).sum(axis=2) > 40
    ink = (im.sum(axis=2) < 150)
    for side, name in enumerate(names):
        x0, x1 = (0, Wd // 2) if side == 0 else (Wd // 2, Wd)
        m = fg.copy(); m[:, :x0] = False; m[:, x1:] = False
        lab, k = nd.label(m); sizes = nd.sum(m, lab, range(1, k + 1)); keep = np.argmax(sizes) + 1; m = nd.binary_fill_holes(lab == keep)
        # limb width: typical horizontal run length of ink in the leg rows (bottom 25 % of the figure)
        ys, xs = np.nonzero(m); top, bot = ys.min(), ys.max()
        runs = []
        for y in range(int(bot - (bot - top) * 0.25), int(bot - (bot - top) * 0.08)):
            row = m[y]; edges = np.diff(np.r_[0, row.astype(np.int8), 0]); s = np.nonzero(edges == 1)[0]; e = np.nonzero(edges == -1)[0]
            runs += list(e - s)
        lw = int(np.median(runs)) if runs else 10
        # thick parts only: opening removes the thin arms / legs, keeps head, hat, torso, hands (hands removed below)
        r = int(lw * 1.5) + 2; st = np.zeros((2 * r + 1, 2 * r + 1), bool); yy, xx = np.ogrid[-r:r + 1, -r:r + 1]; st[yy * yy + xx * xx <= r * r] = True
        thick = nd.binary_opening(m, structure=st)
        lab2, k2 = nd.label(thick); sizes2 = nd.sum(thick, lab2, range(1, k2 + 1))
        big = np.zeros_like(thick)
        for i, sz in enumerate(sizes2):
            if sz > 6000: big |= lab2 == i + 1
        # put the outline back (opening eats a little of the ink border): grow by the line width but stay inside the figure
        solid = nd.binary_fill_holes(big)
        grown = nd.binary_dilation(solid, iterations=lw // 2 + 2) & m
        part = solid | grown
        # head: the big skin-coloured circle; skin = light pinkish white inside the figure
        skin = (im[..., 0] > 236) & (im[..., 1] > 228) & (im[..., 2] > 228) & part
        sl, sk = nd.label(skin); ssz = nd.sum(skin, sl, range(1, sk + 1)); hs = sl == (np.argmax(ssz) + 1)
        rows = hs.sum(axis=1); ey = int(np.argmax(rows)); xs3 = np.nonzero(hs[ey])[0]   # the widest skin row = the circle's equator
        cy, cx, rad = float(ey), (xs3.min() + xs3.max()) / 2, (xs3.max() - xs3.min()) / 2 + lw * 0.5
        YY, XX = np.mgrid[0:H, 0:Wd]; inhead = ((YY - cy) ** 2 + (XX - cx) ** 2 <= (rad + lw * 1.1) ** 2) | (YY < cy)
        head = part & inhead
        # body = the CLOTH colour region (arms are ink-only lines, so they drop out), then its ink outline grown back on
        cloth = (np.abs(im - bg).sum(axis=2) > 40) & ~ink & m & ~inhead
        cl, ck = nd.label(cloth); csz = nd.sum(cloth, cl, range(1, ck + 1)); cloth = np.isin(cl, [i + 1 for i, v in enumerate(csz) if v > 3000])
        cloth = nd.binary_fill_holes(nd.binary_closing(cloth, iterations=6))
        body = (cloth | (nd.binary_dilation(cloth, iterations=11) & ink & m)) & ~inhead
        body = nd.binary_fill_holes(nd.binary_closing(body, iterations=10)) & (cloth | nd.binary_dilation(cloth, iterations=int(lw * 0.75))) & m & ~inhead
        # body: keep only the largest component (drops stray hand blobs)
        bl, bk = nd.label(body); bsz = nd.sum(body, bl, range(1, bk + 1)); body = bl == (np.argmax(bsz) + 1)
        by, bx = np.nonzero(body)
        btop, bbot, bl0, br0 = by.min(), by.max(), bx.min(), bx.max()
        # the body hides behind the head a bit: fill the gap under the chin with the body's top colour so turning the head never shows a hole
        rgba = np.zeros((H, Wd, 4), np.uint8); rgba[..., :3] = im.clip(0, 255)
        def save(mask, fn, pad=6):
            ys2, xs2 = np.nonzero(mask); a, b, c, d = ys2.min() - pad, ys2.max() + pad, xs2.min() - pad, xs2.max() + pad
            a, c = max(0, a), max(0, c); out = rgba[a:b + 1, c:d + 1].copy(); out[..., 3] = (nd.binary_dilation(mask, iterations=1)[a:b + 1, c:d + 1] * 255).astype(np.uint8)
            Image.fromarray(out, 'RGBA').save(f'{OUT}/{fn}'); return int(c), int(a)
        hx0, hy0 = save(head, f'{name}_head.png'); bx0, by0 = save(body, f'{name}_body.png')
        # blank face: ink blobs inside the head circle that do not touch its outline (eyes, brows, mouth, moustache, glasses) -> skin
        inner = ((YY - cy) ** 2 + (XX - cx) ** 2 <= (rad - lw * 1.4) ** 2)
        feat = ((im.sum(axis=2) < 450) | (np.abs(im - im[int(cy), int(cx)]).sum(axis=2) > 60)) & inner & head
        fl, fk = nd.label(nd.binary_dilation(feat, iterations=2)); ring = ((YY - cy) ** 2 + (XX - cx) ** 2 >= (rad - lw * 1.5) ** 2)
        kill = np.zeros_like(feat); circA = np.pi * rad * rad
        for i in range(1, fk + 1):
            comp = fl == i
            if (comp & ring).any() or comp.sum() > 0.08 * circA or comp[:int(cy - rad * 0.55)].any(): continue
            kill |= comp
        skinc0 = np.median(im[hs], axis=0)
        bak = rgba.copy(); rgba[kill, :3] = skinc0.astype(np.uint8)
        save(head, f'{name}_headblank.png'); rgba[:] = bak
        inkc = np.median(im[ink & m], axis=0).astype(int).tolist(); skinc = np.median(im[hs], axis=0).astype(int).tolist()
        # anchors (in source pixels): shoulders = body edge at 18 % down, hips = bottom of the body at 30 % / 70 % width
        sy = int(btop + (bbot - btop) * 0.18); row = np.nonzero(body[sy])[0]
        meta[name] = dict(head=dict(file=f'{name}_head.png', x0=hx0, y0=hy0, cx=float(cx), cy=float(cy), r=float(rad)),
                          body=dict(file=f'{name}_body.png', x0=bx0, y0=by0, top=int(btop), bot=int(bbot), left=int(bl0), right=int(br0)),
                          shoulderL=[int(row.min()) + lw, sy], shoulderR=[int(row.max()) - lw, sy], hipL=[int(bl0 + (br0 - bl0) * 0.36), int(bbot) - lw], hipR=[int(bl0 + (br0 - bl0) * 0.64), int(bbot) - lw],
                          feet=int(bot), lw=lw, ink='#%02x%02x%02x' % tuple(inkc), skin='#%02x%02x%02x' % tuple(skinc))
        print(name, 'lw', lw, 'head r', round(rad), 'body', bl0, btop, br0, bbot, 'feet', bot)
json.dump(meta, open(f'{OUT}/cast.json', 'w'), indent=1)
