from PIL import Image
import json,base64,io
M={'colossus':'warframe','warden':'battleframe','siege':'siegeframe','hunt':'huntframe','monarch':'ascendframe','sentry':'strider_l','hound':'strider_a','bulwark':'strider_m','tempest':'strider_r'}
out={}
tot=0
for src,cls in M.items():
  meta=json.load(open(f'spr/{src}/meta.json'))
  n=meta['n']; fs=200 if meta['px']>300 else 136
  def strip(p,lossless,q):
    s=Image.new('RGBA',(fs*n,fs))
    for i in range(n):
      im=Image.open(f'spr/{src}/{p}{i:02d}.png').convert('RGBA').resize((fs,fs),Image.LANCZOS)
      s.paste(im,(i*fs,0))
    if p=='m':
      # pack mask: R=armour, G=band, use alpha from base
      s=s.convert('RGB')
    b=io.BytesIO(); s.save(b,'WEBP',lossless=lossless,quality=q,method=6); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
  base=strip('b',False,88); mask=strip('m',False,85)
  tot+=len(base)+len(mask)
  out[cls]=dict(n=n,fs=fs,ext=meta['ext'],loop=meta['loop'],base=base,mask=mask)
open('../../ui/sprites3d.js','w').write('// Top-down walk frames rendered from the 3D titan and knight models (tools: see README).\nwindow.SPR3D='+json.dumps(out)+';\n')
print(tot//1024,'KB')
