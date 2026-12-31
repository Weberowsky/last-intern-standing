# python check.py   czyta gotowe WebP: przezroczystosc, wymiary i granice zgodne z manifestem
from sheet import *
import os
bad=[]
def ok(c,t): print(('ok  ' if c else 'ZLE '),t); c or bad.append(t)
def A(f): return np.asarray(webp(f))[...,3]
ok([f['y'] for f in M['floors']]+[M['floors'][-1]['y']+M['floors'][-1]['h']]==[0,702,986,1266,1546,1826,2196,2406],'granice pieter')
for f in M['floors']: i=webp(f['file']); ok(i.size==(780,round(f['h']*2)),f"{f['file']} {i.size}")
a=A('floor-5.webp'); top=int(np.argmax(a[:,390]>128)); ok(a[:top-3].max()==0,f'floor-5: nad dachem przezroczyste do y={top/2}'); ok(a[top+3:].min()==255,'floor-5: ponizej dachu pelne krycie')
for k in '4321B': ok(A(f'floor-{k}.webp').min()==255,f'floor-{k} kryje w calosci')
a=A('floor-ground.webp'); ok(a[:34].min()==255 and a[44:].max()==0,'floor-ground: plyta, nizej przezroczyste')
def border(f): a=A(f); return max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max()),float((a==0).mean())
for f in [M['basement'][k]['file'] for k in ('mattress-L','mattress-R','box')]+[e['file'] for v in M['shadows'].values() for e in v.values()]: b,z=border(f); ok(b<=8 and z>.02,f'{f}: brzeg {b}, pustego {z:.0%}')
for p in M['people']:
    for f in (p['file'],p['look']): b,z=border(f); ok(z>.3,f'{f}: pustego {z:.0%}')
a=A('town-houses.webp'); ok(a[:60].max()==0 and a[-10:].min()==255,f'town-houses: niebo puste {(a==0).mean():.0%}'); ok(a[:300,:2].max()==0 or a[0,0]==0,'town-houses: rog pusty')
a=A('town-clouds.webp'); ok((a==0).mean()>.8,f'town-clouds: pustego {(a==0).mean():.0%}')
print('RAZEM', 'dobrze' if not bad else bad)
