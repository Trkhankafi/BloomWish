"""gcc -O3 -march=native -ffast-math -fopenmp cloud.c -o raw/cloud -lm && python clouds.py"""
import os, subprocess
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
HERE = os.path.dirname(os.path.abspath(__file__))
for n, seed in enumerate([3, 11, 42], 1):
    raw = subprocess.run([f'{HERE}/raw/cloud', '1000', '466', str(seed)], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(466, 1000, 2).astype(float) / 255
    alpha = gaussian_filter(a[..., 1] * (.16 + .84 * np.clip(a[..., 0] * 1.04, 0, 1) ** 1.15), 1.1)   # shadows are thinner
    ys, xs = np.where(alpha > .02)
    alpha = alpha[max(0, ys.min() - 6):ys.max() + 7, max(0, xs.min() - 6):xs.max() + 7]
    Image.fromarray(np.dstack([np.full(alpha.shape + (3,), 255), alpha * 255]).astype(np.uint8), 'RGBA').save(f'{HERE}/../../img/cloud-{n}.webp', 'WEBP', quality=60, alpha_quality=72, method=6)
