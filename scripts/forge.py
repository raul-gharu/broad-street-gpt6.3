"""Offline art finishing. Run from the repo root with the original paintings in
forge-work/. The game loads only approved exports and doesn't need this tool.
"""
from pathlib import Path
import sys, json, random
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps
from scipy.ndimage import label

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / '.agents/skills/generate2dsprite/scripts'))
import forge_hibit as hi

WORK = ROOT / 'forge-work'
OUT = WORK / 'approved'
W, H, AX, AY = 192, 136, 96, 128
RNG = random.Random(93)


def read(name):
    return Image.open(WORK / (name+'.png')).convert('RGB')


def write(picture, path):
    file = OUT / (path + '.png')
    file.parent.mkdir(exist_ok=True, parents=True)
    picture.save(file, optimize=True)


def cut(img, cols, rows, i, pad=0):
    return img.crop((i % cols * img.width // cols+pad, i // cols * img.height // rows+pad,
                     (i % cols+1)*img.width//cols-pad, (i//cols+1)*img.height//rows-pad))


def key(im):
    a=np.asarray(im).astype('int16')
    r,g,b=a.transpose(2,0,1)
    lo=(g>np.maximum(r,b)+22) & (g>58)
    mask=~lo
    # Do not leave detached coloured key noise. A baton or tie can be separate.
    comp,n=label(mask,structure=np.ones((3,3)))
    sizes=np.bincount(comp.ravel())
    mask=(comp>0) & (sizes[comp]>12)
    a[:,:,1]=np.minimum(g,np.maximum(r,b)+7)
    out=Image.fromarray(np.dstack([a,mask*255]).astype(np.uint8))
    if not out.getbbox(): raise ValueError('No opaque pixels')
    return out.crop(out.getbbox())


def cells(sheet,n=4):
    raw=read(sheet)
    return [key(cut(raw,n,n,i,1)) for i in range(n*n)]


def finish(im,h,k=22,pal=None,width=185):
    # Majority vote instead of colour averaging. All drawings share a character palette.
    h=min(h,int((width-3)*im.height/im.width)+2)
    idx,colors,_=hi.pixelize_rgba(np.array(im),h,colors=k,palette=pal,seed=386)
    return Image.fromarray(hi.render(idx,colors))


def plate(im,w,h,k=64,smooth=0):
    idx,pal=hi.pixelize_plate(np.asarray(im),w,h,colors=k,seed=371,smooth=smooth)
    return Image.fromarray(hi.render(idx,pal)).convert('RGB')


def anchor(im,center=.50,y=AY):
    out=Image.new('RGBA',(W,H))
    x=max(2,min(W-2-im.width, round(AX-center*im.width)))
    out.alpha_composite(im,(x,y-im.height))
    return out


def pack(items,cols):
    w,h=items[0].size
    out=Image.new('RGBA',(cols*w,((len(items)+cols-1)//cols)*h))
    for i,im in enumerate(items):out.alpha_composite(im,(w*(i%cols),h*(i//cols)))
    return out


def stagger(im,scale,x):
    # Squash / lean about the fixed floor pivot; never resize each pose to fill.
    return im.transform(im.size,Image.Transform.AFFINE,(1,x,-x*AY,0,1/scale,AY*(1-1/scale)),Image.Resampling.NEAREST)


def stain(im,tier,portrait=False):
    if tier==0:return im
    rgba=np.array(im); rgb=rgba[:,:,:3].astype(np.int16);r,g,b=rgb.transpose(2,0,1)
    x1,y1,x2,y2=im.getbbox()
    # Restrict the ink to the cool ivory cloth ramp. Preserve face, dark seams and ink contour.
    mask=(rgba[:,:,3]>0)&(b>97)&(g>93)&(r-b<78)&(r>b-68)
    if portrait:mask[:66]=False
    else:mask[:int(y1+(y2-y1)*.20)]=False
    ink=Image.new('L',im.size)
    pen=ImageDraw.Draw(ink)
    rng=random.Random(407)
    # Attach clusters to cloth scanlines instead of fixed atlas coordinates.
    for level in range(1,tier+1):
        for j in range([0,4,8,10][level]):
            pos=rng.uniform(.73,1) if portrait else rng.uniform(.26,.48 if level==1 else .90)
            y=min(y2-1,int(y1+pos*(y2-y1)))
            row=np.flatnonzero(mask[y])
            q=rng.uniform(0,.36) if j%2 else rng.uniform(.52,1)
            x=int(row[min(len(row)-1,int(q*len(row)))]) if len(row) else int(x1+(x2-x1)*q)
            size=(.65+level*.73)*(1.83 if portrait else 1)
            for blob in range(8+level*3):
                a=x+round(rng.gauss(0,size*1.65));b0=y+round(rng.gauss(0,size*1.43))
                rad=round(size*rng.random()**3*.94)
                pen.ellipse((a-rad,b0-rad,a+rad,b0+rad+int(rng.random()*level)),fill=255)
            if level>1:pen.line((x-3,y-6,x+2,y+6),fill=255,width=1)
    a=mask & (np.asarray(ink)>0)
    rgba[a,:3]=[142,16,37]
    rgba[a&(r<179),:3]=[83,16,35]
    rgba[a&(g>215),:3]=[204,37,41]
    return Image.fromarray(rgba)


def fighter(path,images,heights,pivots):
    src=np.concatenate([a[:,:,:3][a[:,:,3]==255] for a in map(np.asarray,images)])
    palette=hi.kmeans_palette(src,24,seed=31)
    sprites=[]
    for i,(frame,h,x) in enumerate(zip(images,heights,pivots,strict=True)):
        tile=anchor(finish(frame,h,pal=palette),x)
        sprites.append(tile)
    if path=='hero':
        for tier in range(4):
            sheet=pack([stain(f,tier) for f in sprites],8)
            write(sheet,'cast/hero'+str(tier))
    else:
        # Additional anticipation, passing and follow-through phases are based on
        # the approved keys, preventing hand and weapon identity from drifting.
        n=len(sprites)
        if n==8:sprites.extend([stagger(sprites[2],.90,-.09),stagger(sprites[3],.95,-.07)])
        sprites.extend([stagger(sprites[0],.963,.022),stagger(sprites[1],.966,-.036),
                        stagger(sprites[2],.93,.056),stagger(sprites[3],.95,-.048),
                        stagger(sprites[6],.866,.13),stagger(sprites[5],.79,-.135)])
        write(pack(sprites,4),'cast/'+path)
    return sprites


def cast():
    hero=sum((cells('hero-'+ch) for ch in 'abc'),[])
    h=[96,89,88,94, 92,92,73,106, 92,95,92,91, 94,89,75,72,
       96,94,92,94, 84,67,89,80, 94,94,94,93, 93,80,29,70,
       95,94,91,93, 83,94,96,94, 94,97,71,62, 89,90,101,94]
    anchorX=[.50,.50,.50,.38, .39,.50,.50,.50, .47,.30,.37,.32, .45,.32,.48,.32,
             .50,.48,.51,.48, .40,.35,.32,.36, .49,.43,.43,.48, .52,.48,.50,.47,
             .50,.40,.39,.50, .50,.31,.31,.32, .45,.35,.32,.41, .50,.47,.50,.50]
    fighter('hero',hero,h,anchorX)
    mobs, extra=cells('mob'),cells('mob-extra')
    bosses, more=cells('boss'),cells('boss-extra')
    for i,(name,heights,origins) in enumerate([
        ('boxer',[91,86,83,89,91,89,88,33],[.5,.5,.5,.36,.5,.5,.5,.5]),
        ('rush',[90,81,64,90,91,83,88,31],[.50,.46,.5,.31,.5,.5,.5,.5]),
        ('iron',[97,96,103,92,96,93,95,35],[.45,.48,.42,.35,.45,.44,.5,.5]),
        ('shooter',[92,89,91,91,91,87,91,33],[.50,.48,.42,.39,.49,.50,.55,.50])
    ]):
        idx=i*4
        fighter(name,mobs[idx:idx+4]+extra[idx:idx+4],heights,origins)
    for i,(name,heights,origins,bonus) in enumerate([
        ('ox',[114,111,123,72,113,110,114,43,96,110],[.5,.5,.5,.48,.5,.5,.5,.5,.45,.36],[bosses[12],bosses[13]]),
        ('razor',[101,89,94,90,101,91,96,36,106,70],[.47,.48,.45,.38,.5,.5,.5,.5,.48,.41],[bosses[14],more[13]]),
        ('king',[105,100,104,99,104,101,101,35,70,98],[.5,.50,.37,.32,.49,.5,.5,.5,.5,.42],[bosses[15],more[14]])
    ]):
        idx=i*4
        fighter(name,bosses[idx:idx+4]+more[idx:idx+4]+bonus,heights,origins)
    sheet=read('faces')
    for i,name in enumerate(['hero','ox','razor','king']):
        face=plate(cut(sheet,2,2,i,5),112,112,k=44).convert('RGBA')
        if i==0:
            for t in range(4):write(stain(face,t,True),'faces/'+name+str(t))
        else:write(face,'faces/'+name)
    strip=[]
    for name in ['hero0','hero1','hero2','hero3','boxer','rush','iron','shooter','ox','razor','king']:
        im=Image.open(OUT/'cast'/(name+'.png'))
        for c in ([0,3,7,11,13,25] if name.startswith('hero') else [0,1,2,3,6,7]):
            strip.append(cut(im,im.width//W,im.height//H,c))
    spriteProof=Image.new('RGB',(1152,136*11),(73,83,104))
    ss=pack(strip,6)
    spriteProof.paste(ss,(0,0),ss)
    spriteProof.save(WORK/'cast-review.png')


def props():
    raw=cells('props')
    store=[]
    for idx,height in enumerate([44,50,51,83,45,58,50,54,46,44,51,23,26,21,124,124]):
        src=finish(raw[idx],height,k=21,width=109)
        box=Image.new('RGBA',(112,96))
        if idx>=14:
            write(src,'world/dress'+str(idx-5))
            continue
        box.alpha_composite(src,((112-src.width)//2,92-src.height))
        store.append(box)
        if idx>=11:continue
        damaged=ImageEnhance.Brightness(box).enhance(.73)
        pen=ImageDraw.Draw(damaged)
        left,top,right,bottom=box.getbbox()
        x0=round((left+right)/2)
        for j in range(4):
            path=[]; x=x0+RNG.randint(-9,9)
            for y in range(top+4,bottom-1,4):
                x+=RNG.randint(-5,6);path.append((x,y))
            pen.line([(x+1,y) for x,y in path],fill='#ffbc70',width=2)
            pen.line(path,fill='#1a131c',width=2)
        damaged.putalpha(box.getchannel('A'))
        pen.polygon([(x0-12,top-2),(x0+4,top+16),(x0+9,top-2)],(0,0,0,0))
        store.append(damaged)
    write(pack(store,5),'cast/items')
    scenic=cells('dress',3)
    for i,height in enumerate([270,67,136,150,174,53,40,218,186]):
        src=finish(scenic[i],height,k=32,width=298)
        write(src,'world/dress'+str(i))


def grade(im,num):
    # A small stage-dependent transfer curve, keeping darkest values inky.
    v=np.asarray(im.convert('RGB')).astype(float)/255
    lum=v@np.array([.299,.587,.114])
    low=np.array([[0,17,31],[3,4,26],[8,0,20]])[num]/255
    mult=[1.11,1.28,1.48][num]
    v=lum[:,:,None]+(v-lum[:,:,None])*mult
    v=(v-.46)*[1.09,1.1,1.15][num]+.46
    v+=low*(1-lum[:,:,None])
    if num==0:
        greens=np.clip((v[:,:,1]-v[:,:,2]-.05)*5,0,1)*np.clip((.50-lum)*3,0,1)
        v[:,:,0]-=greens*.13
        v[:,:,1]+=greens*.026
    elif num==1:
        v[:,:,2]+=.065*(1-lum)
    else:
        v+=np.array([.012,.014,.025])
    return Image.fromarray(np.uint8(np.clip(v*255,0,255)))


def scenery():
    ground=read('ground')
    for i,keyname in enumerate(['park','bull','dig']):
        raw=read(keyname)
        first=cut(raw,1,2,0,3); second=cut(raw,1,2,1,3)
        # The two adjoining paintings are viewed as one continuous street at 1.5x.
        whole=Image.new('RGB',(first.width*2,first.height))
        whole.paste(first,(0,0));whole.paste(second,(first.width,0))
        geo=plate(grade(whole,i),1552,216,k=78)
        # Give the join a material occluder instead of blending two landmarks together.
        if i==0:tree,ht=0,240
        elif i==1:tree,ht=3,198
        else:tree,ht=7,235
        overlay=Image.open(OUT/'world'/('dress'+str(tree)+'.png'))
        overlay=overlay.resize((int(overlay.width*ht/overlay.height),ht),Image.Resampling.NEAREST)
        geo.paste(overlay,(776-overlay.width//2,216-ht),overlay)
        write(geo,'world/'+keyname)
        floor=plate(grade(cut(ground,1,3,i,3),i),824,151,k=44)
        write(floor,'world/'+keyname+'-floor')
        write(geo.crop((68,0,488,216)),'world/'+keyname+'-preview')


def posters():
    # Key art gets a larger palette than a gameplay background. No baked text.
    write(plate(read('menu'),960,540,106),'ui/title')
    for i,name in enumerate(['defeat','victory']):
        write(plate(cut(read('closing'),1,2,i,1),960,270,82),'ui/'+name)
    # Sparse lacquer texture used only as the typographic opacity mask.
    im=Image.new('L',(900,390),255)
    p=ImageDraw.Draw(im)
    for _ in range(1800):
        x=RNG.randrange(im.width);y=RNG.randrange(im.height)
        r=RNG.choice([1,1,1,2,3]);c=RNG.randrange(0,211)
        p.ellipse((x,y,x+r,y+r),c)
    for _ in range(128):
        x=RNG.randrange(im.width);y=RNG.randrange(im.height)
        p.line((x,y,x+RNG.randrange(4,36),y-RNG.randrange(1,5)),RNG.randrange(25,220),1)
    layer=Image.new('RGBA',im.size,'white');layer.putalpha(im);write(layer,'ui/grit')
    brush=Image.new('L',(840,156),0);p=ImageDraw.Draw(brush)
    for y in range(6,150):
        start=RNG.randint(8,34)+round((150-y)*.2)
        end=RNG.randint(675,784)+round((150-y)*.12)
        if y<14 or y>139:end=RNG.randint(250,806)
        if y<9 or y>145:start=RNG.randint(25,240)
        p.line((start,y,end,y),255,2)
    for _ in range(380):
        x=RNG.randrange(10,828); y=RNG.randrange(5,150)
        if x>603 or x<99 or y<16 or y>138:p.line((x,y,x+RNG.randrange(3,31),y),RNG.randrange(255))
    layer=Image.new('RGBA',brush.size,'white');layer.putalpha(brush);write(layer,'ui/brush')


if __name__=='__main__':
    for task in sys.argv[1:] or ['cast','props','scenery','posters']:
        print('Finishing',task,flush=True)
        {'cast':cast,'props':props,'scenery':scenery,'posters':posters}[task]()
