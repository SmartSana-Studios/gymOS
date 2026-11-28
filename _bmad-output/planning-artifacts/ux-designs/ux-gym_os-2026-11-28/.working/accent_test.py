from contrast import *
tests = {'platform gold':'#E0971F','very pale yellow':'#FFF3B0','very dark navy':'#12122E','near black':'#050505','pure white':'#FFFFFF','mid green':'#2E8B57','royal blue':'#1E40AF','hot pink':'#FF2D87','grey':'#808080','red':'#D32F2F'}
for th in ['dark','light']:
    t=T[th]; bgs=[t['background'],t['surface'],t['surfaceRaised']]
    print('==',th)
    for n,h in tests.items():
        f,d1 = adjust(h,bgs,3.0,th); x,d2=adjust(h,bgs,4.5,th)
        # on-accent: pick better of white/black
        on = '#FFFFFF' if cr('#FFFFFF',f)>=cr('#000000',f) else '#000000'
        mn=min(cr(f,b) for b in bgs); mx=min(cr(x,b) for b in bgs)
        print(f'{n:18s} in {h} fill {f} ({mn:.2f}) text {x} ({mx:.2f}) on {on} {cr(on,f):.2f}')
# also light status variants check surface tint pairs w/ tertiary etc.
