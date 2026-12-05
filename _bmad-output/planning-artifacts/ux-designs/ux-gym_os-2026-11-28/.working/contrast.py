"""WCAG contrast checks for the member-app revamp tokens. Run: uv run python contrast.py"""
import sys, json

def lin(c):
    c /= 255
    return c/12.92 if c <= 0.04045 else ((c+0.055)/1.055)**2.4
def rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def lum(h):
    r,g,b = rgb(h); return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)
def cr(a,b):
    la,lb = lum(a),lum(b)
    if la<lb: la,lb=lb,la
    return (la+0.05)/(lb+0.05)
def blend(fg,bg,a):
    f,b = rgb(fg),rgb(bg)
    return '#%02X%02X%02X' % tuple(round(f[i]*a+b[i]*(1-a)) for i in range(3))

# ---- OKLCH helpers for the accent adjustment algorithm
def srgb_to_lin(h): return [lin(v) for v in rgb(h)]
def lin_to_srgb(x):
    x = max(0,min(1,x)); return 255*(12.92*x if x<=0.0031308 else 1.055*x**(1/2.4)-0.055)
def to_oklab(h):
    r,g,b = srgb_to_lin(h)
    l=(0.4122214708*r+0.5363325363*g+0.0514459929*b)**(1/3)
    m=(0.2119034982*r+0.6806995451*g+0.1073969566*b)**(1/3)
    s=(0.0883024619*r+0.2817188376*g+0.6299787005*b)**(1/3)
    return (0.2104542553*l+0.7936177850*m-0.0040720468*s,
            1.9779984951*l-2.4285922050*m+0.4505937099*s,
            0.0259040371*l+0.7827717662*m-0.8086757660*s)
def from_oklab(L,a,b):
    l=(L+0.3963377774*a+0.2158037573*b)**3
    m=(L-0.1055613458*a-0.0638541728*b)**3
    s=(L-0.0894841775*a-1.2914855480*b)**3
    r=4.0767416621*l-3.3077115913*m+0.2309699292*s
    g=-1.2684380046*l+2.6097574011*m-0.3413193965*s
    bb=-0.0041960863*l-0.7034186147*m+1.7076147010*s
    return r,g,bb
def in_gamut(rgbl): return all(-1e-4<=v<=1+1e-4 for v in rgbl)
def oklch_to_hex(L,C,H):
    import math
    # reduce chroma until in gamut
    c=C
    while c>=0:
        a,b = c*math.cos(H), c*math.sin(H)
        rgbl = from_oklab(L,a,b)
        if in_gamut(rgbl): break
        c -= 0.002
    rgbl = from_oklab(L,max(c,0)*math.cos(H),max(c,0)*math.sin(H))
    return '#%02X%02X%02X' % tuple(round(lin_to_srgb(v)) for v in rgbl)
def adjust(hexv, backgrounds, target, theme):
    """Step OKLCH lightness 0.005 toward white (dark) or black (light) until contrast >= target vs every background."""
    import math
    L,a,b = to_oklab(hexv); C = math.hypot(a,b); H = math.atan2(b,a)
    cur = hexv
    if min(cr(cur,bg) for bg in backgrounds) >= target: return cur, 0.0
    step = 0.005 if theme=='dark' else -0.005
    L0 = L
    while 0.0 <= L <= 1.0:
        L += step
        cur = oklch_to_hex(min(max(L,0),1),C,H)
        if min(cr(cur,bg) for bg in backgrounds) >= target: return cur, L-L0
    return cur, L-L0

T = {
 'dark': dict(
   background='#0B0B0D', surface='#17181B', surfaceRaised='#232428',
   textPrimary='#F5F6F7', textSecondary='#9AA5B1', textTertiary='#8794A5',
   border='#2E3035', borderStrong='#6B7F9B',
   accent='#E0971F', onAccent='#000000',
   success_text='#4ADE80', success_fill='#22C55E', success_tint='#0F2F1E', success_on='#000000',
   warning_text='#FBBF24', warning_fill='#F59E0B', warning_tint='#33260D', warning_on='#000000',
   danger_text='#F87171', danger_fill='#EF4444', danger_tint='#391417', danger_on='#000000',
   info_text='#60A5FA', info_fill='#3B82F6', info_tint='#10263F', info_on='#000000',
   action_text='#A78BFA', action_fill='#8B5CF6', action_tint='#241A3F', action_on='#000000',
   neutral_text='#B0B8C4', neutral_fill='#6B7686', neutral_tint='#1E2530', neutral_on='#000000'),
 'light': dict(
   background='#FAFAF7', surface='#F0F0EA', surfaceRaised='#FFFFFF',
   textPrimary='#14202F', textSecondary='#485468', textTertiary='#5B6779',
   border='#DEDFE3', borderStrong='#7C8696',
   accent='#BC7C06', onAccent='#000000',
   success_text='#106B2E', success_fill='#15803D', success_tint='#E2F3E8', success_on='#FFFFFF',
   warning_text='#8A5300', warning_fill='#B45309', warning_tint='#FBEFD6', warning_on='#FFFFFF',
   danger_text='#B3261E', danger_fill='#C62828', danger_tint='#FCE6E4', danger_on='#FFFFFF',
   info_text='#1D4ED8', info_fill='#2563EB', info_tint='#E3ECFC', info_on='#FFFFFF',
   action_text='#6D3FD6', action_fill='#7C3AED', action_tint='#EDE6FB', action_on='#FFFFFF',
   neutral_text='#4B5563', neutral_fill='#6B7280', neutral_tint='#E8E9EC', neutral_on='#FFFFFF'),
}

def report(overrides=None):
    fails = []
    out = {}
    for th,t in T.items():
        rows = []
        bgs = ['background','surface','surfaceRaised']
        for k in ['textPrimary','textSecondary','textTertiary']:
            for bg in bgs: rows.append((f'{k} on {bg}',t[k],t[bg],4.5))
        for bg in bgs: rows.append((f'borderStrong on {bg} (UI)',t['borderStrong'],t[bg],3.0))
        for bg in bgs[:2]: rows.append((f'accent(platform) as UI on {bg}',t['accent'],t[bg],3.0))
        rows.append(('onAccent on accent',t['onAccent'],t['accent'],4.5))
        for s in ['success','warning','danger','info','action','neutral']:
            for bg in bgs: rows.append((f'{s}_text on {bg}',t[s+'_text'],t[bg],4.5))
            for bg in bgs[:2]: rows.append((f'{s}_fill (UI) on {bg}',t[s+'_fill'],t[bg],3.0))
            rows.append((f'{s}_on on {s}_fill',t[s+'_on'],t[s+'_fill'],4.5))
            rows.append((f'{s}_text on {s}_tint',t[s+'_text'],t[s+'_tint'],4.5))
            rows.append((f'{s}_tint vs background (chip UI, informational)',t[s+'_tint'],t['background'],1.0))
        out[th]=rows
    return out

if __name__=='__main__':
    res = report()
    for th,rows in res.items():
        print('==',th)
        for name,a,b,need in rows:
            r = cr(a,b); ok = r>=need
            if need>1 and (not ok or '-v' in sys.argv):
                print(f'{"PASS" if ok else "FAIL"} {r:5.2f} (need {need}) {name}  {a} on {b}')

def extras():
    from itertools import product
    print('-- extras')
    # inverse toast
    for th,(bg,fg) in {'dark':('#F5F6F7','#0A0F17'),'light':('#14202F','#F5F6F7')}.items():
        print(f'toast {th} text {cr(fg,bg):.2f}')
    # accent-text for platform gold on tint (accent-muted = accent fill 14% over surface)
    for th in T:
        t=T[th]
        acc_text = {'dark':'#E0971F','light':'#956100'}[th]
        fill = t['accent']
        muted = blend(fill,t['surface'],0.14)
        print(th,'accent-text on accent-muted',f'{cr(acc_text,muted):.2f}', muted, '| accent fill on surface', f'{cr(fill,t["surface"]):.2f}', 'on background', f'{cr(fill,t["background"]):.2f}', 'on raised', f'{cr(fill,t["surfaceRaised"]):.2f}', '| accent-text on bg', f'{cr(acc_text,t["background"]):.2f}')
    # scanner: white text on black 60% scrim over worst-case white camera frame
    for a in (0.55,0.6,0.65):
        wc = blend('#000000','#FFFFFF',a); print('scanner scrim',a,wc,f'white on it {cr("#FFFFFF",wc):.2f}')
    # focus ring / selected outlines done by accent fill
    # disabled button text (exempt) just report
    for th in T:
        t=T[th]; print(th,'textTertiary on tint', {s:round(cr(t['textTertiary'],t[s+'_tint']),2) for s in ['success','warning','danger','info','action','neutral']})
    # white on dark celebration
if __name__=='__main__': extras()
