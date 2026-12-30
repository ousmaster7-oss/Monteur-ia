# Flacon 3D rendu sur blanc et sur noir -> PNG transparents img/flacon/00..28.png (usage : python detourer.py)
import numpy as np, os; from PIL import Image
d=os.path.dirname(os.path.abspath(__file__)); os.makedirs(d+'/img/flacon',exist_ok=True); box=None
A=[]
for n in range(29):
    w,b=[np.asarray(Image.open(f'{d}/flacon3d/stills/{k:05.2f}.jpg').convert('RGB')).astype(float)/255 for k in (n,n+100)]
    a=np.clip(1-(w-b).mean(2),0,1); a=np.clip((a-.06)/.88,0,1); c=np.where(a[...,None]>.02,np.clip(b/np.maximum(a[...,None],.02),0,1),0); A.append((a,c))
m=np.max([a for a,_ in A],0)>.1; y=np.where(m.any(1))[0]; x=np.where(m.any(0))[0]; X=(x[0]-6,y[0]-6,x[-1]+7,y[-1]+7); print(X)
for n,(a,c) in enumerate(A): Image.fromarray((np.dstack([c,a])*255).round().astype('uint8')).crop(X).save(f'{d}/img/flacon/{n:02d}.png')
