# contact sheet, small on purpose: python film/ad/view.py OUT COLS WIDTH files...
import sys; from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); I=[Image.open(f).convert('RGB') for f in sys.argv[4:]]; h=round(w*I[0].height/I[0].width); s=Image.new('RGB',(c*w,h*-(-len(I)//c)))
for i,m in enumerate(I): s.paste(m.resize((w,h),Image.LANCZOS),(i%c*w,i//c*h))
s.save(o,quality=78)
