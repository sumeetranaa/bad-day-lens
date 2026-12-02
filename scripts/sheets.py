"""Contact sheets (max 1600 px wide) from a pass folder. Usage: python3 scripts/sheets.py <passDir>"""
import sys, os
from PIL import Image, ImageDraw
d = sys.argv[1]
def grid(files, labels, out, cols, cell_w):
    ims = [Image.open(os.path.join(d, f)).convert('RGB') for f in files]
    ch = int(ims[0].height * cell_w / ims[0].width)
    rows = (len(ims) + cols - 1) // cols
    S = Image.new('RGB', (cols * (cell_w + 6), rows * (ch + 22)), 'white'); dr = ImageDraw.Draw(S)
    for i, (im, lab) in enumerate(zip(ims, labels)):
        x, y = (i % cols) * (cell_w + 6), (i // cols) * (ch + 22)
        dr.text((x + 2, y + 4), lab, fill=(0, 0, 0)); S.paste(im.resize((cell_w, ch), Image.LANCZOS), (x, y + 20))
    if S.width > 1600: S = S.resize((1600, int(S.height * 1600 / S.width)), Image.LANCZOS)
    S.save(os.path.join(d, out))
sit = ['typical', 'deuteranomaly', 'noon-sun-on-a-bus', 'tired-eyes', 'dim-evening', 'budget-laptop']
grid([f'situation-{s}.png' for s in sit], sit, 'sheet-situations.png', 3, 520)
groups = ['screen', 'room', 'warmth', 'cvd', 'sharpness', 'contrast']
grid([f'group-{g}-{l}.png' for g in groups for l in ['low', 'mid', 'high']], [f'{g} {l}' for g in groups for l in ['low', 'mid', 'high']], 'sheet-groups.png', 6, 260)
grid(['self-deuteranopia.png', 'self-direct-sun.png', 'device-tablet.png', 'device-mobile.png'], ['tool under deuteranopia', 'tool under direct sun', 'tablet', 'mobile'], 'sheet-self.png', 2, 780)
print('sheets done')
