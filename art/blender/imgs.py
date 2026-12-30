import cv2,numpy as np
RECOL={'cook':[('#e07b39','#c8506e')]}   # pomaranczowy jest zarezerwowany dla rzeczy do klikania
def img(name,clip=1):
    im=cv2.imread(f'./p/{name}.png',-1).astype(np.float32)
    for a,b in RECOL.get(name,[]):
        a,b=[np.array([int(h[i:i+2],16) for i in (5,3,1)],np.float32) for h in (a,b)]; d=np.abs(im[...,:3]-a).max(-1); im[...,:3][d<13]=b
        im[...,:3]=np.clip(im[...,:3],0,255)
    return im[:int(im.shape[0]*clip)]
