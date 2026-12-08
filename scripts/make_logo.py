from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
src = Image.open(root / "Gemini_Generated_Image_2gyfci2gyfci2gyf.png").convert("RGB")
a = np.array(src).astype(float)
bg = np.array([246.0, 245.0, 241.0])

out = root / "assets"
out.mkdir(exist_ok=True)

d = np.max(np.abs(a - bg), axis=2)
alpha = np.clip((d - 6) / 34.0, 0, 1)
a0 = np.clip(alpha, 0.02, 1)[..., None]
unmixed = np.clip((a - (1 - a0) * bg) / a0, 0, 255)

navy = np.array([19.0, 26.0, 42.0])
orange = np.array([255.0, 83.0, 47.0])
gray = np.array([92.0, 107.0, 126.0])


def recolor(img, navy_to, gray_to, orange_to=orange):
    c = img.copy()
    dn = np.linalg.norm(c - navy, axis=2)
    do = np.linalg.norm(c - orange, axis=2)
    dg = np.linalg.norm(c - gray, axis=2)
    is_navy = (dn < do) & (dn < dg + 40)
    is_gray = (dg < dn) & (dg < do)
    c[is_navy] = navy_to
    c[is_gray] = gray_to
    c[~is_navy & ~is_gray] = orange_to
    return c


def save(name, rgb, al, box=None):
    im = np.dstack(
        [np.clip(rgb, 0, 255).astype("uint8"), (al * 255).astype("uint8")]
    )
    im = Image.fromarray(im, "RGBA")
    if box:
        im = im.crop(box)
    im.save(out / name)
    print(name, im.size)


save("logo-dark.png", unmixed, alpha)
save(
    "logo-light.png",
    recolor(unmixed, np.array([247.0, 249.0, 252.0]), np.array([160.0, 176.0, 194.0])),
    alpha,
)
save("mark-dark.png", unmixed, alpha, (420, 600, 1630, 1130))
save(
    "mark-light.png",
    recolor(unmixed, np.array([247.0, 249.0, 252.0]), np.array([160.0, 176.0, 194.0])),
    alpha,
    (420, 600, 1630, 1130),
)
