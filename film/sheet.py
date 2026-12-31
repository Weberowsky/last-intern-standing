# contact sheet: python film/sheet.py OUT COLS files...
import sys; from PIL import Image,ImageDraw
o,c,*f=sys.argv[1:]; c=int(c); w=1920//c; h=w*9//16; r=-(-len(f)//c); s=Image.new('RGB',(w*c,h*r))
for i,p in enumerate(f): im=Image.open(p).convert('RGB').resize((w,h),Image.LANCZOS); ImageDraw.Draw(im).text((6,4),p.replace('\\','/').split('/')[-1][:-4],fill=(255,0,0)); s.paste(im,(i%c*w,i//c*h))
s.save(o,quality=int(__import__("os").environ.get("Q","90")))
