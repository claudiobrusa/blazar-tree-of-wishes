"""Generate the coordinated digital postcard and social artwork."""
import argparse
import io
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
assets = root / 'public' / 'assets'
output = root / 'public' / 'media'
logo = Image.open(assets/'blazar-white.png').convert('RGBA')
tree = Image.open(assets/'tree-email.jpg').convert('RGB')
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('roboto_font', type=Path, help='Official variable Roboto TTF from Google Fonts')
roboto = TTFont(parser.parse_args().roboto_font)
roboto.flavor = None
face = io.BytesIO()
roboto.save(face)

def font(size, weight=400):
    inner = ImageFont.truetype(io.BytesIO(face.getvalue()),size)
    if 'fvar' in roboto:
        inner.set_variation_by_axes([weight if axis.axisTag=='wght' else axis.defaultValue for axis in roboto['fvar'].axes])
    return inner

for social in (False, True):
    w, h = 1080, 1350
    base = Image.new('RGB',(w,h),'#071121')
    art = tree.resize((850,821),Image.Resampling.LANCZOS)
    mask = Image.new('L',art.size)
    edge = mask.load()
    for y in range(art.height):
        for x in range(art.width):
            edge[x,y] = int(255*min(1,x/113,(art.width-1-x)/113,y/118,(art.height-1-y)/124))
    base.paste(art,((w-art.width)//2,268),mask)
    mark = logo.resize((244,79),Image.Resampling.LANCZOS)
    base.paste(mark,((w-mark.width)//2,48),mark)
    draw = ImageDraw.Draw(base)
    def line(y,text,size,color='#f5f7fb',weight=400):
        draw.text((w/2,y),text,anchor='mt',font=font(size,weight),fill=color)
    draw.line((110,155,970,155),fill='#2b415a',width=2)
    line(190,'N A T A L E   2 0 2 6',22,'#bbcbdf',650)
    line(234,'Blazar Tree of Wishes',65,'#fff6e9',780)
    line(320,'Un augurio, una pallina, un dono.',32,'#ffd7a0',570)
    line(1033,'A te chiediamo soltanto un pensiero.',34,'#f5f7fb',520)
    line(1084,'Al dono pensiamo noi.',34,'#ffd7a0',700)
    if social:
        line(1172,'Buone feste da Blazar Group',31,'#afc8e8',620)
        line(1236,'Ogni augurio accende una luce per i bambini.',24,'#c6d3e6')
    else:
        draw.rounded_rectangle((307,1153,773,1238),radius=17,fill='#ffd497',outline='#fff2ca',width=2)
        line(1180,'Aggiungi il tuo augurio',31,'#231609',750)
        line(1276,'Partecipa dal link personale nella tua email.',24,'#c6d3e6')
    filename = 'blazar-tree-social.jpg' if social else 'blazar-tree-cartolina.jpg'
    base.save(output/filename,quality=91,optimize=True,progressive=True)
