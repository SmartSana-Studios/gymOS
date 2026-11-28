"""Tab bar, segmented control and occupancy meter contrast checks. Run: uv run python tab_bar_check.py
Tab bar background = surface. Text (selected label) needs 4.5, UI (indicator, icon glyph) needs 3.
Extends contrast.py and accent_test.py; does not replace them."""
from contrast import *
tests = {'platform gold':'#E0971F','very pale yellow':'#FFF3B0','very dark navy':'#12122E','near black':'#050505','pure white':'#FFFFFF','mid green':'#2E8B57','royal blue':'#1E40AF','hot pink':'#FF2D87','grey':'#808080','red':'#D32F2F'}
bad = 0
for th in ['dark','light']:
    t = T[th]; bgs=[t['background'],t['surface'],t['surfaceRaised']]; bar=t['surface']
    print('==',th,'tab bar background (surface)',bar)
    for n,h in tests.items():
        fill,_ = adjust(h,bgs,3.0,th); txt,_ = adjust(h,bgs,4.5,th)
        on = '#FFFFFF' if cr('#FFFFFF',fill)>=cr('#000000',fill) else '#000000'
        r_label = cr(txt,bar); r_ind = cr(fill,bar); r_icon_on_ind = cr(on,fill); r_icon_ios = cr(fill,bar)
        ok = r_label>=4.5 and r_ind>=3 and r_icon_on_ind>=4.5 and r_icon_ios>=3
        bad += (not ok)
        print(f'{n:17s} label(accent-text) {r_label:5.2f}  indicator(accent-fill) {r_ind:5.2f}  android icon(on-accent on fill) {r_icon_on_ind:5.2f}  ios icon(accent-fill) {r_icon_ios:5.2f}  {"PASS" if ok else "FAIL"}')
    print('unselected text-secondary on bar', round(cr(t['textSecondary'],bar),2), '| text-primary on bar', round(cr(t['textPrimary'],bar),2))
    for s in ['danger','warning']:
        print(f'badge {s}_fill on bar', round(cr(t[s+'_fill'],bar),2), f'| badge on-fill on fill', round(cr(t[s+'_on'],t[s+'_fill']),2))
    # segmented control: selected thumb surface-raised on track surface, border accent-fill, label text-primary
    print('segmented: text-primary on raised', round(cr(t['textPrimary'],t['surfaceRaised']),2), '| text-secondary on surface (unselected)', round(cr(t['textSecondary'],t['surface']),2), '| raised vs surface (thumb edge, informational)', round(cr(t['surfaceRaised'],t['surface']),2), '| platform accent-fill on raised', round(cr(t['accent'],t['surfaceRaised']),2))
    # occupancy meter: filled segment text-secondary vs background/surface (UI 3), empty segment border-strong
    print('occupancy: filled(text-secondary) on background/surface', round(cr(t['textSecondary'],t['background']),2), round(cr(t['textSecondary'],t['surface']),2), '| empty(border-strong) on background/surface', round(cr(t['borderStrong'],t['background']),2), round(cr(t['borderStrong'],t['surface']),2))
    # timeline nodes: fills on background (UI 3), border-strong outline
    print('timeline node fills on background:', {s: round(cr(t[s+'_fill'],t['background']),2) for s in ['success','danger','info','warning','action','neutral']}, '| glyph on-fill on fill:', {s: round(cr(t[s+'_on'],t[s+'_fill']),2) for s in ['success','danger','info','warning','action']})
    # notification type chips: status text on status tint (already 4.5+) and neutral text on neutral tint
    print('notif chip neutral text on tint', round(cr(t['neutral_text'],t['neutral_tint']),2), '| on surface', round(cr(t['neutral_text'],t['surface']),2))
    # session-required overlay: action on-fill on action fill and info on-fill
    print('overlay action on-fill', round(cr(t['action_on'],t['action_fill']),2), 'info on-fill', round(cr(t['info_on'],t['info_fill']),2))
print('FAILS:',bad)
