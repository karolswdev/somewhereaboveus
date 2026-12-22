# The plans bench.mjs left, drawn: walked (orange) under the laid cord (white), its crumbs (green: a rounded turn).
import json,sys
from PIL import Image,ImageDraw
for tag in sys.argv[1:]:
    d='analysis/qa/cord/r24/T/bench/';cells=json.load(open(d+tag+'-plans.json'));S=150;W=330;H=390;n=6
    im=Image.new('RGB',(W*n,H*-(-len(cells)//n)),'#111');g=ImageDraw.Draw(im)
    for i,c in enumerate(cells):
        ox=i%n*W+70;oy=i//n*H+40;top=max(q[1] for q in c['w'])
        P=lambda q:(ox+q[0]*S,oy+(top-q[1])*S)
        near=[q for q in c['w'] if top-q[1]<2.2];g.line([P(q) for q in near],fill='#a50',width=5)
        g.line([P(q) for q in c['p'] if top-q[1]<2.2],fill='#fff',width=2)
        for q in c['c']:
            if top-q[1]<2.2:
                x,y=P(q);g.ellipse((x-3,y-3,x+3,y+3),fill='#4f4' if q[2] else '#8cf')
        g.text((i%n*W+100,i//n*H+5),c['name'],fill='#ff8')
    im.save(d+tag+'.png')
