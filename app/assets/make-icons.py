# Draws the iOS app icon (1024x1024, no transparency, as Apple asks) and the launch screen picture
# from the same shapes as icon.svg in the repo root, so the app uses the site's own logo.
# Run from app/assets: python3 make-icons.py  (needs Pillow). Then I copy the results into
# ios/App/App/Assets.xcassets (AppIcon-512@2x.png and the three Splash.imageset pictures).
from PIL import Image, ImageDraw

BG, FRAME, CHECK = (0x13, 0x12, 0x10), (0xED, 0xE8, 0xDE), (0xE5, 0x48, 0x3A)
N = 4096                      # drawn large, then scaled down for smooth edges
f = N / 100.0                 # icon.svg uses a 100 x 100 view box


def X(x): return (25.942 + 0.126619 * x) * f   # icon.svg: translate(25.942 14.800) scale(0.126619)
def Y(y): return (14.800 + 0.126619 * y) * f
def L(v): return 0.126619 * v * f


im = Image.new('RGB', (N, N), BG)
d = ImageDraw.Draw(im)
# Card frame: 330 x 506 at (25, 25), corner 26, 50 wide line centered on the edge.
d.rounded_rectangle([X(0), Y(0), X(380), Y(556)], radius=L(51), fill=FRAME)
d.rounded_rectangle([X(50), Y(50), X(330), Y(506)], radius=max(1, L(1)), fill=BG)
# Check mark: 63 wide, round ends and corner.
pts = [(X(a), Y(b)) for a, b in [(88.5, 303.5), (164.5, 392), (304.5, 189.5)]]
w = L(63)
d.line(pts, fill=CHECK, width=int(round(w)), joint='curve')
for a, b in pts:
    d.ellipse([a - w / 2, b - w / 2, a + w / 2, b + w / 2], fill=CHECK)

im.resize((1024, 1024), Image.LANCZOS).save('app-icon-1024.png')
S = 2732
splash = Image.new('RGB', (S, S), BG)
splash.paste(im.resize((760, 760), Image.LANCZOS), ((S - 760) // 2, (S - 760) // 2))
splash.save('splash-2732.png')
