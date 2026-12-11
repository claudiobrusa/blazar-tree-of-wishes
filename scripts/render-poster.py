"""Render the static tree fallback and campaign art from the scene's geometry."""
from math import cos, sin, tau, sqrt
from pathlib import Path
from random import Random

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public" / "assets"
WIDTH, HEIGHT = 880, 850
MID_X, BASE = WIDTH / 2, 710
rng = Random(26062)

def project(x, y, z):
    depth = 1 + z * .063
    return MID_X + 124 * x * depth, BASE - 108 * y * depth + z * 29

def spiral(i, turns, phase):
    t = i / 600
    a = t * tau * turns + phase
    r = (2.39 - 2.32 * t) * (.93 + .07 * sin(t * 23 + bool(phase)))
    return project(r * cos(a), .32 + 5 * t, r * sin(a))

def disk(draw, xy, radius, color):
    x, y = xy
    draw.ellipse((x-radius, y-radius, x+radius, y+radius), fill=color)

base = Image.new("RGB", (WIDTH, HEIGHT), "#071121")
sky = Image.new("RGB", base.size)
sky_draw = ImageDraw.Draw(sky)
for level in range(40):
    scale = 1-level/43
    brightness = 4+level//2
    sky_draw.ellipse((MID_X-510*scale,430-490*scale,MID_X+510*scale,430+490*scale),
                     fill=(brightness//2,brightness,brightness*2))
base = ImageChops.add(base, sky.filter(ImageFilter.GaussianBlur(36)))
light = Image.new("RGB", base.size)
draw = ImageDraw.Draw(light)
for i in range(450):
    x, y = rng.randrange(WIDTH), rng.randrange(HEIGHT)
    a = rng.randrange(12,82)
    disk(draw, (x,y), rng.choice((.45,.65,.95,1.3)), (a//2,a*3//4,a))
for radius, alpha in ((1.66,35),(2.12,59),(2.18,30),(2.62,112),(2.74,47),(2.94,30)):
    path = [(project(radius*cos(i*tau/190),.03,radius*sin(i*tau/190))) for i in range(191)]
    draw.line(path, fill=(alpha//3,alpha, min(255,alpha*2)),width=2)
for i in range(110):
    a = i*tau/110
    draw.line([project(r*cos(a),.04,r*sin(a)) for r in (2.40, 2.50 if i%4==0 else 2.45)],
              fill=(27,74,117))
for i in range(4700):
    t, a = rng.random(), rng.random()*tau
    r = (2.27-2.2*t)*(.32+.68*rng.random()**.31)
    r *= .94+.06*sin(t*43+a*3)
    v = rng.random()
    c = ((173,113,63) if v>.95 else (130,199,251) if v>.79 else (25,99,194))
    strength=.28+rng.random()*.72
    disk(draw, project(r*cos(a),.26+5*t,r*sin(a)), .32+2.2*rng.random()**3,
         tuple(round(ch*strength) for ch in c))
for turns, phase, tint, width in ((5.3,0,(71,191,255),3),(6.4,2.18,(180,114,55),2),(6.4,4.36,(31,94,164),1)):
    draw.line([spiral(i,turns,phase) for i in range(601)], fill=tint, width=width)
for index, c in enumerate(((255,179,93),(94,218,250),(192,211,255),(159,132,255),(255,179,93),(94,218,250),(192,211,255))):
    y = 2.48 if index==0 else .56+((index*.618033+.09)%1)*4.02
    a = tau/4 if index==0 else index*2.39996+.42
    r=2.42*(1-y/5.49)
    x,v=project(r*cos(a),y,r*sin(a))
    radius=16 if index==0 else 12
    disk(draw,(x,v),radius+2,c)
    disk(draw,(x,v),radius-1,tuple(round(ch*.32) for ch in c))
    disk(draw,(x-4,v-5),radius/3,tuple(round(ch*.91) for ch in c))
    disk(draw,(x-5,v-6),2,(255,250,227))
    draw.rounded_rectangle((x-4,v-radius-5,x+4,v-radius),2,fill=(244,208,158))
x, y = project(0,5.51,0)
draw.polygon(((x,y-34),(x+18,y),(x,y+34),(x-18,y)),fill=(255,219,145))
draw.polygon(((x,y-25),(x+13,y),(x,y+25),(x-13,y)),fill=(255,248,207))
draw.line((x-58,y,x+58,y),fill=(234,187,111),width=2)
draw.line((x,y-55,x,y+55),fill=(234,187,111),width=2)
for offset in (3,12):
    blurred=light.filter(ImageFilter.GaussianBlur(offset))
    base=ImageChops.add(base,blurred)
tree=ImageChops.add(base,light)
tree.save(ASSETS/'tree-still.webp', quality=89, method=6)
tree.save(ASSETS/'tree-email.jpg', quality=88, optimize=True)
