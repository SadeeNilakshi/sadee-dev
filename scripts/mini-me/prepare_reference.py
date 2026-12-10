"""Step 1 for the Mini-Me: prepare the reference picture for projection.

Finds the character's bounds in reference/Graduation Day in Saree and Gown.png and
"bleeds" her colours outward over the plain background, so that surfaces at the
model's silhouette sample her outfit, never the white page. Writes ref_bled.png and
bbox.txt to <temp>/sadeesha-mini-me for prepare_model.py.

Run:  python scripts/mini-me/prepare_reference.py   (needs numpy + Pillow)
"""
import os, tempfile
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(HERE, "..", "..", "reference", "Graduation Day in Saree and Gown.png")
WORK = os.path.join(tempfile.gettempdir(), "sadeesha-mini-me")
os.makedirs(WORK, exist_ok=True)

im = Image.open(REF).convert("RGB")
a = np.asarray(im).astype(np.float32)
bg = a[:20, :20].reshape(-1, 3).mean(0)
mask = np.abs(a - bg).sum(2) > 40
rows, cols = mask.sum(1), mask.sum(0)
y0 = int(np.argmax(rows > 3)); y1 = len(rows) - int(np.argmax(rows[::-1] > 3)) - 1
x0 = int(np.argmax(cols > 3)); x1 = len(cols) - int(np.argmax(cols[::-1] > 3)) - 1

m = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(5))
filled = (np.asarray(m) > 0).astype(np.float32)
out = a.copy()
for _ in range(60):
    col = np.clip(out * filled[..., None], 0, 255).astype(np.uint8)
    c = np.asarray(Image.fromarray(col).filter(ImageFilter.BoxBlur(3))).astype(np.float32)
    w = np.asarray(Image.fromarray((filled * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(3))).astype(np.float32) / 255
    new = (filled == 0) & (w > 0.02)
    out[new] = (c / np.maximum(w[..., None], 1e-3))[new]
    filled[new] = 1

Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(os.path.join(WORK, "ref_bled.png"))
open(os.path.join(WORK, "bbox.txt"), "w").write(f"{x0} {x1} {y0} {y1} {im.width} {im.height}")
print("bounds", x0, x1, y0, y1, "->", WORK)
