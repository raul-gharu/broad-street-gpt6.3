"""Hi-Bit production pass for First Light. Source artwork stays in forge-work.
The approved standalone exports are checked into assets and public/assets.
"""
from PIL import Image, ImageEnhance, ImageOps
from forge import OUT, ROOT, cells, cut, key, fighter, read, plate, finish, write


def portraits():
    sheet = read('night-faces')
    for i, actor in enumerate(('chime', 'sable', 'voss', 'ria')):
        source = cut(sheet, 2, 2, i, 3)
        write(plate(source, 112, 112, k=44), 'faces/'+actor)
        write(plate(source, 240, 240, k=60), 'cards/'+actor)
    for i, actor in enumerate(('kade','ox','razor','king')):
        write(plate(cut(read('faces'), 2, 2, i, 3), 240, 240, k=60), 'cards/'+actor)
    write(plate(ImageOps.fit(read('first-light'),(1280,540),centering=(.5,.56)),960,405,92),'ui/dawn')


def cast():
    for prefix, mains, people in [
        ('night', 'night-boss', [('chime',112,72,.49),('sable',101,94,.35),
                                 ('voss',109,107,.37),('wild',87,79,.38)]),
        ('lady', 'lady-crew', [('ember',91,90,.34),('jet',90,85,.28),
                               ('anchor',97,96,.45),('indigo',92,90,.38)])]:
        main,more = cells(mains),cells(prefix+'-react')
        for j,(name,h,hit,pivot) in enumerate(people):
            i = j * 4
            poses = main[i:i+4] + more[i:i+4]
            sizes = [h, h-9, h+5 if name in ('chime','anchor') else h-2, hit, h-2, h, h-1, int(.37*h)]
            fighter(name,poses,sizes,[.50,.47,.46,pivot,.50,.5,.51,.5])


def streets():
    for i,h in enumerate((100,144,58,150)):
        obj = key(cut(read('night-ride'),2,2,i,4))
        write(finish(obj,h,k=30,width=436),'world/dress'+str(11+i))
    for i,street in enumerate(('erd','lady','broad')):
        src = read(street)
        blocks = [cut(src,1,2,j,3) for j in (0,1)]
        if i==2: blocks.append(cut(read('square'),1,2,0,4))
        width=776 if i!=2 else 728
        body=Image.new('RGB',(width*len(blocks),216))
        for j,band in enumerate(blocks):
            hi = ImageEnhance.Color(band).enhance([1.17,1.34,1.15][i])
            band = ImageEnhance.Brightness(hi).enhance([1.16,1.09,1.02][i])
            body.paste(plate(band,width,216,k=83),(width*j,0))
        post = Image.open(ROOT/'assets/world/dress9.png')
        post = post.resize((int(post.width*210/post.height),210), Image.Resampling.NEAREST)
        for j in range(1,len(blocks)):body.paste(post,(j*width-post.width//2,6),post)
        write(body,'world/'+street)
        x=[894,134,1685][i]
        write(body.crop((x,0,x+420,216)),'world/'+street+'-preview')
        floor = cut(read('night-floor'),1,3,i,6)
        write(plate(floor,824,151,k=46),'world/'+street+'-floor')
    write(plate(cut(read('square'),1,2,1,5),728,216,k=83),'world/sunrise')


def wear():
    # Torn fabric and soot, not splashes. Use the original, registered suit masks.
    import numpy as np
    for folder in ['faces','cast']:
        for i in range(1,4):
            plain=np.asarray(Image.open(OUT/folder/'hero0.png').convert('RGBA'))
            before=Image.open(OUT/folder/('hero'+str(i)+'.png')).convert('RGBA')
            marks=np.asarray(before)
            a=plain.copy()
            damaged=(plain!=marks).any(axis=2) & (plain[:,:,3]>0)
            a[damaged, :3]=np.where((marks[:,:,0][damaged]>=153)[:,None],(153,116,78),(86,74,69))
            write(Image.fromarray(a),folder+'/hero'+str(i))


if __name__=='__main__':
    cast()
    portraits()
    streets()
    wear()
