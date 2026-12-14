import sys, glob
from PIL import Image, ImageDraw
src, dst = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 5
fs = sorted(glob.glob(src + '/s*.png'))
ims = [Image.open(f) for f in fs]
w, h = ims[0].size
sc = 0.6; W = int(w*sc); H = int(h*sc)
rows = (len(ims)+cols-1)//cols
sheet = Image.new('RGB', (cols*W, rows*H), 'black'); d = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(fs, ims)):
    sheet.paste(im.convert('RGB').resize((W, H)), ((i % cols)*W, (i//cols)*H))
    d.text(((i % cols)*W+6, (i//cols)*H+6), f.split('/')[-1], fill='yellow')
sheet.save(dst); print(sheet.size)
