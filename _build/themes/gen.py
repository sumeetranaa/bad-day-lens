# Theme explorations for Bad Day Lens: five full-app mockups, one HTML each.
import pathlib
OUT = pathlib.Path(__file__).parent

FONTS = """
@font-face{font-family:'Inter Tight';src:url(../../docs/assets/fonts/inter-tight-latin.woff2) format('woff2');font-weight:100 900}
@font-face{font-family:'Manrope';src:url(../../docs/assets/fonts/manrope-wght.woff2) format('woff2');font-weight:200 800}
"""
# SVG colour filters used to show the "bad day" inside the device
SVGDEFS = """<svg width="0" height="0" style="position:absolute"><defs>
<filter id="deutan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="0.367 0.861 -0.228 0 0  0.280 0.673 0.047 0 0  -0.012 0.043 0.969 0 0  0 0 0 1 0"/></filter>
<filter id="protan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="0.152 1.053 -0.205 0 0  0.115 0.786 0.099 0 0  -0.004 -0.048 1.052 0 0  0 0 0 1 0"/></filter>
<filter id="tritan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="1.256 -0.077 -0.179 0 0  -0.078 0.931 0.148 0 0  0.005 0.691 0.304 0 0  0 0 0 1 0"/></filter>
<filter id="achro" color-interpolation-filters="linearRGB"><feColorMatrix type="saturate" values="0"/></filter>
</defs></svg>"""

def sample(cls=''):
    rows = [('T4', '#0E7C66', 'Old Town', 'Platform A', 'On time', 'ok', '3'),
            ('21', '#2B3F9E', 'Northgate Hospital', 'Bay 2', 'Delayed', 'late', '8'),
            ('T2', '#0E7C66', 'Seafront Loop', 'Platform B', 'On time', 'ok', '11'),
            ('7', '#2B3F9E', 'University', 'Bay 1', 'Delayed', 'late', '19')]
    bars = [(30, 20), (70, 45), (52, 50), (38, 44), (60, 42), (80, 58), (44, 30)]
    return f"""<div class="smp {cls}">
  <div class="smp-top"><b class="smp-logo"></b><b>Ridebell</b><span class="smp-tab on">Stops</span><span class="smp-tab">Journeys</span><span class="smp-tab">Card</span></div>
  <div class="smp-body">
    <div class="smp-kicker">● LIVE DEPARTURES</div>
    <div class="smp-h1">Harbour Street</div>
    <div class="smp-meta">Stop 14 · towards Old Town and Northgate</div>
    <div class="smp-grid">
      <div class="smp-card">{''.join(f'<div class="smp-row"><i style="background:{c}">{n}</i><div><b>{d}</b><span>{p}</span></div><em class="{k}">{s}</em><strong>{m}<small> min</small></strong></div>' for n,c,d,p,s,k,m in rows)}</div>
      <div class="smp-card smp-chart"><b>How busy is T4?</b><div class="bars">{''.join(f'<span><i style="height:{a}%"></i><i class="u" style="height:{u}%"></i></span>' for a,u in bars)}</div><div class="smp-key"><i></i>Today <i class="u"></i>Usually</div></div>
    </div>
  </div>
</div>"""

SAMPLE_CSS = """
.smp{position:absolute;inset:0;background:#FBFAF6;color:#151513;font-family:'Inter Tight',sans-serif;overflow:hidden}
.smp-top{display:flex;align-items:center;gap:14px;height:44px;padding:0 22px;border-bottom:1px solid #ECEAE3;font-size:13px}
.smp-logo{width:18px;height:18px;border-radius:5px;background:#F2B705}
.smp-tab{color:#6B6A65;font-size:11.5px}.smp-tab.on{background:#151513;color:#fff;padding:4px 10px;border-radius:99px}
.smp-body{padding:20px 28px}
.smp-kicker{font-size:9px;font-weight:700;letter-spacing:.12em;color:#0E7C66}
.smp-h1{font-size:30px;font-weight:700;letter-spacing:-.02em;margin:4px 0 2px}
.smp-meta{font-size:11px;color:#8A8880}
.smp-grid{display:grid;grid-template-columns:1.6fr 1fr;gap:12px;margin-top:16px}
.smp-card{background:#fff;border:1px solid #ECEAE3;border-radius:12px;padding:8px 14px}
.smp-row{display:grid;grid-template-columns:28px 1fr auto 44px;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #F1EFE9;font-size:11.5px}
.smp-row:last-child{border:0}
.smp-row i{display:grid;place-items:center;width:26px;height:26px;border-radius:7px;color:#fff;font-style:normal;font-weight:700;font-size:10px}
.smp-row span{display:block;color:#9A988F;font-size:9.5px}
.smp-row em{font-style:normal;font-size:9px;font-weight:700;padding:3px 8px;border-radius:99px;color:#fff}
.smp-row em.ok{background:#3A9A4F}.smp-row em.late{background:#D2472F}
.smp-row strong{font-size:18px;text-align:right}.smp-row small{font-size:9px;font-weight:500;color:#8A8880}
.smp-chart b{font-size:11.5px}
.bars{display:flex;align-items:flex-end;gap:7px;height:110px;margin-top:10px}
.bars span{flex:1;display:flex;align-items:flex-end;gap:2px;height:100%}
.bars i{flex:1;background:#D9653B;border-radius:2px 2px 0 0}.bars i.u{background:#5DA34C}
.smp-key{display:flex;align-items:center;gap:5px;font-size:9px;color:#8A8880;margin-top:8px}
.smp-key i{width:7px;height:7px;background:#D9653B;border-radius:2px}.smp-key i.u{background:#5DA34C;margin-left:8px}
"""

def shell(name, css, header, panel, stage, note):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{FONTS}{SAMPLE_CSS}
*{{box-sizing:border-box}}html,body{{margin:0;width:1440px;height:900px;overflow:hidden}}
{css}</style></head><body>{SVGDEFS}
<div class="app">{header}<div class="main">{panel}{stage}</div></div>
<div class="theme-tag"><b>{name}</b><span>{note}</span></div>
</body></html>"""

# ------------------------------------------------------------------ shared panel content
SECTIONS = [('Screen', 'What the display does to your design.', [('seg', ['Standard', 'Budget', 'Outdoors'], 1), ('slider', 'Brightness', 40)]),
            ('Room', 'The light that falls on the screen.', [('seg', ['Indoor', 'Daylight', 'Direct sun'], 1), ('slider', 'Light', 72)]),
            ('Eyes', 'Who is looking, and how well they see.', [('chips', ['Typical', 'Deutan', 'Protan', 'Tritan', 'No colour'], 1), ('slider', 'Sharpness', 25)]),
            ('Checks', 'Real rules, applied to the sample.', [('toggles', ['Text at 200%', 'Dark mode'], None)])]

def panel_html(numfmt=lambda i: str(i)):
    out = []
    for i, (t, why, ctl) in enumerate(SECTIONS, 1):
        body = ''
        for kind, data, on in ctl:
            if kind == 'seg':
                body += '<div class="c-seg">' + ''.join(f'<span class="{"on" if j == on else ""}">{x}</span>' for j, x in enumerate(data)) + '</div>'
            elif kind == 'chips':
                body += '<div class="c-chips">' + ''.join(f'<span class="{"on" if j == on else ""}">{x}</span>' for j, x in enumerate(data)) + '</div>'
            elif kind == 'slider':
                body += f'<div class="c-sl"><label>{data}</label><div class="trk"><i style="width:{on}%"></i><b style="left:{on}%"></b></div><output>{on}%</output></div>'
            else:
                body += ''.join(f'<div class="c-tg"><span>{x}</span><i class="{"on" if j == 1 else ""}"></i></div>' for j, x in enumerate(data))
        out.append(f'<section class="card"><header><span class="num">{numfmt(i)}</span><div><h2>{t}</h2><p>{why}</p></div><span class="inf">i</span></header>{body}</section>')
    return '<aside class="panel">' + ''.join(out) + '</aside>'

def header_html(extra=''):
    return f"""<header class="top"><div class="brand"><span class="mark"></span><b>Bad Day Lens</b><em>See how your design holds up on a bad day.</em></div>{extra}
<div class="dev"><span class="on">Desktop</span><span>Tablet</span><span>Mobile</span></div>
<div class="acts"><span class="btn">Report</span><span class="btn cta">Your screenshot</span></div></header>"""

def pills(items):
    return '<div class="pills">' + ''.join(f'<span class="pill">{x} <i>×</i></span>' for x in items) + '</div>'

BASE = """
.app{width:1440px;height:900px;display:flex;flex-direction:column}
.top{height:68px;display:flex;align-items:center;gap:20px;padding:0 28px;flex:none}
.brand{display:flex;align-items:center;gap:10px;margin-right:auto}.brand b{font-size:17px}.brand em{font-style:normal;font-size:13px;opacity:.65}
.dev{display:flex;padding:3px;border-radius:11px}.dev span{padding:7px 14px;border-radius:8px;font-size:13px}
.acts{display:flex;gap:8px}.btn{padding:10px 16px;border-radius:10px;font-size:13.5px;font-weight:600}
.main{flex:1;display:grid;grid-template-columns:372px 1fr;min-height:0}
.panel{padding:16px;overflow:hidden;display:flex;flex-direction:column;gap:12px}
.card{border-radius:16px;padding:16px 18px}
.card header{display:flex;gap:12px;align-items:flex-start;margin-bottom:12px}
.card header div{flex:1}.card h2{margin:0;font-size:15px}.card p{margin:2px 0 0;font-size:12px;opacity:.7}
.num{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;font-size:11px;font-weight:700;flex:none}
.inf{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;font-size:11px;font-weight:700;font-style:italic;font-family:Georgia,serif;flex:none}
.c-seg{display:grid;grid-template-columns:repeat(3,1fr);padding:3px;border-radius:10px;margin-bottom:12px}
.c-seg span{text-align:center;padding:7px 0;font-size:12px;border-radius:7px}
.c-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}.c-chips span{padding:5px 10px;border-radius:99px;font-size:11.5px}
.c-sl{display:grid;grid-template-columns:72px 1fr 40px;align-items:center;gap:10px;font-size:12px}
.c-sl output{text-align:right;opacity:.7}
.trk{position:relative;height:4px;border-radius:2px}.trk i{position:absolute;left:0;top:0;bottom:0;border-radius:2px}
.trk b{position:absolute;top:50%;width:15px;height:15px;margin:-7.5px 0 0 -7.5px;border-radius:50%}
.c-tg{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;padding:5px 0}
.c-tg i{width:32px;height:19px;border-radius:10px;position:relative}.c-tg i::after{content:'';position:absolute;top:2.5px;left:2.5px;width:14px;height:14px;border-radius:50%;background:#fff}
.c-tg i.on::after{left:15.5px}
.stage{position:relative;padding:20px 28px;display:flex;flex-direction:column;min-width:0;overflow:hidden}
.bar{display:flex;align-items:center;gap:12px}.pills{display:flex;gap:6px;flex:1;overflow:hidden}
.pill{padding:6px 10px 6px 12px;border-radius:99px;font-size:12px;white-space:nowrap}.pill i{font-style:normal;opacity:.5;margin-left:4px}
.peek{padding:8px 14px;border-radius:99px;font-size:12.5px;font-weight:600}
.view{flex:1;display:grid;place-items:center;position:relative}
.device{position:relative;width:860px;height:520px;border-radius:18px;padding:12px 12px 24px}
.device .scr{position:relative;width:100%;height:100%;overflow:hidden;border-radius:6px}
.theme-tag{position:fixed;left:24px;bottom:18px;display:flex;gap:10px;align-items:baseline;padding:9px 14px;border-radius:10px;background:rgba(0,0,0,.78);color:#fff;font:600 13px 'Inter Tight',sans-serif;backdrop-filter:blur(8px)}
.theme-tag span{font-weight:400;opacity:.8;font-size:12px}
"""

themes = {}

# 1 ---------------------------------------------------------------- Daylight
themes['1-daylight'] = shell('1 · Daylight', BASE + """
body{background:#F6F1E7;font-family:'Inter Tight',sans-serif;color:#1C1A16}
.top{background:#FBF8F1;border-bottom:1px solid #E9E1D0}.brand b{font-family:'Bitstream Charter',Charter,Georgia,serif;font-size:21px;font-weight:700}
.mark{width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#FFE8A8,#F2A93B 60%,#D9772B)}
.dev{background:#EFE7D6}.dev .on{background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.btn{border:1px solid #DCD2BE;background:#fff}.btn.cta{background:#1C1A16;color:#FCE9B8;border-color:#1C1A16}
.panel{background:#F6F1E7;border-right:1px solid #E9E1D0}
.card{background:#FFFDF8;border:1px solid #ECE3D1}.card h2{font-family:'Bitstream Charter',Georgia,serif;font-size:17px}
.num{background:#F2A93B;color:#1C1A16}.inf{border:1px solid #CDBF9F;color:#7C6F55}
.c-seg{background:#F1EADC}.c-seg .on{background:#fff;font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.c-chips span{border:1px solid #E2D7C1}.c-chips .on{background:#1C1A16;color:#fff;border-color:#1C1A16}
.trk{background:#E7DECB}.trk i{background:linear-gradient(90deg,#F7D27A,#E58B2E)}.trk b{background:#fff;border:2px solid #E58B2E}
.c-tg i{background:#E2D8C4}.c-tg i.on{background:#E58B2E}
.stage{background:radial-gradient(1200px 700px at 100% -10%,rgba(255,214,120,.55),rgba(255,214,120,0) 60%),linear-gradient(#F3ECDD,#EFE6D3)}
.pill{background:#fff;border:1px solid #E5DAC4}.peek{border:1px solid #CDBF9F;background:rgba(255,255,255,.6)}
.device{background:#2A2622;box-shadow:0 40px 80px -30px rgba(90,60,20,.45)}
.scr > .smp{filter:contrast(.62) brightness(1.1) saturate(.75)}
.glare{position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,250,235,0) 30%,rgba(255,250,235,.75) 48%,rgba(255,250,235,.15) 62%,rgba(255,250,235,0) 75%);mix-blend-mode:screen;pointer-events:none}
.sun-arc{position:absolute;right:36px;top:60px;width:300px;height:120px}
.lux{position:absolute;right:60px;top:150px;font:600 12px 'Inter Tight';color:#9A6A1E;letter-spacing:.08em}
""", header_html(), panel_html(), f"""<section class="stage"><div class="bar">{pills(['Budget screen', 'Daylight · 20,000 lux', '40% brightness'])}<span class="peek">Show original</span></div>
<svg class="sun-arc" viewBox="0 0 300 120"><path d="M10 110 Q150 -30 290 110" fill="none" stroke="#D8A85A" stroke-dasharray="3 5"/><circle cx="196" cy="34" r="13" fill="#F2A93B"/><circle cx="196" cy="34" r="26" fill="#F2A93B" opacity=".18"/></svg>
<div class="view"><div class="device"><div class="scr">{sample()}<div class="glare"></div></div></div></div></section>""",
 'Warm paper, sunlight and glare. The room is the hero: a sun arc and light leaking across the screen.')

# 2 ---------------------------------------------------------------- After Dark
themes['2-after-dark'] = shell('2 · After Dark', BASE + """
body{background:#0B0C10;font-family:'Manrope',sans-serif;color:#E9E7F0}
.top{background:rgba(255,255,255,.02);border-bottom:1px solid rgba(255,255,255,.07)}
.mark{width:26px;height:26px;border-radius:8px;background:conic-gradient(from 200deg,#FF9F43,#FF5E7E,#7A5CFF,#2FD3E0,#FF9F43);box-shadow:0 0 18px rgba(255,140,80,.5)}
.dev{background:rgba(255,255,255,.06)}.dev .on{background:rgba(255,255,255,.14)}
.btn{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}.btn.cta{background:linear-gradient(135deg,#FF9F43,#FF5E7E);border:0;color:#16080A;box-shadow:0 10px 30px -10px rgba(255,110,90,.7)}
.panel{background:#0E0F14;border-right:1px solid rgba(255,255,255,.06)}
.card{background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.025));border:1px solid rgba(255,255,255,.08)}
.num{background:rgba(255,159,67,.15);color:#FFB36B;border:1px solid rgba(255,159,67,.35)}.inf{border:1px solid rgba(255,255,255,.2);color:#A9A6B8}
.c-seg{background:rgba(255,255,255,.05)}.c-seg .on{background:rgba(255,255,255,.14);font-weight:700}
.c-chips span{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}.c-chips .on{background:#E9E7F0;color:#0B0C10}
.trk{background:rgba(255,255,255,.1)}.trk i{background:linear-gradient(90deg,#FF5E7E,#FF9F43)}.trk b{background:#fff;box-shadow:0 0 12px rgba(255,159,67,.8)}
.c-tg i{background:rgba(255,255,255,.12)}.c-tg i.on{background:#FF9F43}
.stage{background:radial-gradient(800px 500px at 60% 55%,rgba(255,140,70,.22),rgba(255,140,70,0) 70%),radial-gradient(600px 400px at 10% 0%,rgba(122,92,255,.18),transparent 70%),#08090C}
.pill{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}.peek{border:1px solid rgba(255,255,255,.22)}
.device{background:#000;box-shadow:0 0 0 1px rgba(255,255,255,.08),0 50px 120px -30px rgba(255,120,60,.45)}
.scr .smp{filter:sepia(.55) saturate(1.3) hue-rotate(-12deg) brightness(.82) contrast(.9)}
.clock{position:absolute;left:28px;bottom:26px;font:700 44px 'Manrope';letter-spacing:-.03em;color:#fff}
.clock span{display:block;font:500 12px 'Manrope';letter-spacing:.14em;color:#FFB36B}
""", header_html(), panel_html(), f"""<section class="stage"><div class="bar">{pills(['Night light 2,700 K', 'Dark room', '20% brightness', 'Tired eyes 20/40'])}<span class="peek">Show original</span></div>
<div class="view"><div class="device"><div class="scr">{sample()}</div></div></div></section>""",
 'Dark, glassy and warm. Built around the night: a glowing screen in a dark room, night-light amber as the accent.')

# 3 ---------------------------------------------------------------- Lens
themes['3-lens'] = shell('3 · The Lens', BASE + """
body{background:#F4F5F7;font-family:'Inter Tight',sans-serif;color:#0F1115}
.top{background:#fff;border-bottom:1px solid #E6E8EC}
.mark{width:26px;height:26px;border-radius:50%;border:3px solid #0F1115;box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 8px #5B4CFF}
.dev{background:#EEF0F3}.dev .on{background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.btn{border:1px solid #DDE0E5;background:#fff}.btn.cta{background:#5B4CFF;color:#fff;border-color:#5B4CFF}
.panel{background:#FAFBFC;border-right:1px solid #E6E8EC}
.card{background:#fff;border:1px solid #E6E8EC}
.num{font-family:'JetBrains Mono',monospace;background:none;color:#5B4CFF;border:1px solid #CFCBFF;border-radius:6px}
.inf{border:1px solid #D5D8DE;color:#6C7280}
.c-seg{background:#F1F2F5}.c-seg .on{background:#fff;font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.c-chips span{border:1px solid #E1E4E9}.c-chips .on{background:#0F1115;color:#fff}
.c-sl output{font-family:'JetBrains Mono',monospace;font-size:11px}
.trk{background:#E6E8EC}.trk i{background:#0F1115}.trk b{background:#fff;border:1.5px solid #0F1115}
.c-tg i{background:#DADDE3}.c-tg i.on{background:#5B4CFF}
.stage{background:#ECEEF2;background-image:radial-gradient(#D7DAE0 1px,transparent 1px);background-size:18px 18px}
.pill{background:#fff;border:1px solid #DDE0E5;font-family:'JetBrains Mono',monospace;font-size:11px}.peek{border:1px solid #C9CDD4;background:#fff}
.device{background:#15171C;box-shadow:0 40px 80px -36px rgba(15,17,21,.5)}
.scr > .smp{filter:url(#deutan) contrast(.62) brightness(1.12)}
.lens{position:absolute;left:330px;top:120px;width:250px;height:250px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 6px #fff,0 0 0 7px #0F1115,0 30px 60px -10px rgba(0,0,0,.45)}
.lens .smp{left:-330px;top:-120px;width:836px;height:484px;right:auto;bottom:auto}
.lens-lbl{position:absolute;left:600px;top:390px;font:500 11px 'JetBrains Mono';background:#0F1115;color:#fff;padding:5px 9px;border-radius:6px}
.lens-lbl2{position:absolute;left:80px;top:420px;font:500 11px 'JetBrains Mono';background:#fff;color:#0F1115;padding:5px 9px;border-radius:6px;border:1px solid #D5D8DE}
""", header_html(), panel_html(lambda i: f'0{i}'), f"""<section class="stage"><div class="bar">{pills(['budget-screen', 'deutan 1.0', 'contrast 62%'])}<span class="peek">Show original</span></div>
<div class="view"><div class="device"><div class="scr">{sample()}<div class="lens">{sample()}</div><span class="lens-lbl">inside the lens: your original</span><span class="lens-lbl2">outside: the bad day</span></div></div></div></section>""",
 'A precise instrument. A lens you drag over the preview shows the original inside it, the bad day around it.')

# 4 ---------------------------------------------------------------- Field Report
themes['4-field-report'] = shell('4 · Field Report', BASE + """
body{background:#F2F0EA;font-family:'Inter Tight',sans-serif;color:#111}
.top{background:#FFD400;border-bottom:2px solid #111}.brand b{font-size:19px;font-weight:800;text-transform:uppercase;letter-spacing:-.01em}.brand em{opacity:.8}
.mark{width:24px;height:24px;background:repeating-linear-gradient(45deg,#111 0 5px,#FFD400 5px 10px);border:2px solid #111}
.dev{background:rgba(0,0,0,.08)}.dev .on{background:#111;color:#FFD400}
.btn{border:2px solid #111;background:#fff}.btn.cta{background:#111;color:#FFD400}
.panel{background:#F2F0EA;border-right:2px solid #111}
.card{background:#fff;border:2px solid #111;border-radius:6px;box-shadow:4px 4px 0 #111}
.card h2{text-transform:uppercase;font-weight:800;letter-spacing:.02em;font-size:14px}
.num{background:#111;color:#FFD400;border-radius:4px}.inf{border:2px solid #111}
.c-seg{border:2px solid #111;border-radius:6px;padding:0;gap:0}.c-seg span{border-radius:0;font-weight:600}.c-seg .on{background:#FFD400}
.c-chips span{border:1.5px solid #111;border-radius:4px;font-weight:600}.c-chips .on{background:#111;color:#FFD400}
.trk{background:#DDD9CF;height:6px;border-radius:0}.trk i{background:#111;border-radius:0}.trk b{background:#FFD400;border:2px solid #111;border-radius:3px}
.c-tg i{background:#DDD9CF;border:2px solid #111}.c-tg i.on{background:#FFD400}.c-tg i::after{background:#111;top:.5px;left:.5px}.c-tg i.on::after{left:13.5px}
.stage{background:#E9E6DD}
.pill{background:#fff;border:2px solid #111;border-radius:4px;font-weight:600}.peek{border:2px solid #111;border-radius:6px;background:#fff}
.device{background:#111;width:760px;height:470px;border-radius:10px}
.scr > .smp{filter:contrast(.5) brightness(1.25) saturate(.6)}
.stamps{position:absolute;right:28px;top:72px;width:300px;display:grid;gap:8px}
.stamp{background:#fff;border:2px solid #111;border-radius:6px;padding:10px 12px;font-size:12px;box-shadow:3px 3px 0 #111}
.stamp b{display:inline-block;padding:2px 8px;border-radius:3px;font-size:11px;font-weight:800;margin-right:6px;text-transform:uppercase}
.g{background:#2E9B4F;color:#fff}.p{background:#FFD400;color:#111;border:1.5px solid #111}.x{background:#D33A22;color:#fff}
.view{place-items:center start;padding-left:10px}
""", header_html(), panel_html(), f"""<section class="stage"><div class="bar">{pills(['Budget screen', 'Direct sun', 'Hazy lens'])}<span class="peek">Show original</span></div>
<div class="view"><div class="device"><div class="scr">{sample()}</div></div></div>
<div class="stamps"><div class="stamp"><b class="x">Bad</b>Direct sun: 11 text colours fail</div><div class="stamp"><b class="p">Poor</b>Deutan: On time vs Delayed ΔE 6.3</div><div class="stamp"><b class="g">Good</b>Text at 200%: nothing clipped</div><div class="stamp"><b class="x">Bad</b>20/200: 10 px text too small</div></div></section>""",
 'Bold and blunt, like a site inspection. Every condition gets a Good, Poor or Bad stamp next to the preview.')

# 5 ---------------------------------------------------------------- Spectrum
themes['5-spectrum'] = shell('5 · Spectrum', BASE + """
body{font-family:'Manrope',sans-serif;color:#14121F;background:#EEEAF6}
.app{background:radial-gradient(900px 600px at 0% 0%,#FFD9C7,transparent 60%),radial-gradient(900px 700px at 100% 0%,#C9E6FF,transparent 60%),radial-gradient(900px 600px at 60% 100%,#E3D3FF,transparent 60%),#F4F1FA}
.top{background:rgba(255,255,255,.45);backdrop-filter:blur(20px);border-bottom:1px solid rgba(255,255,255,.7)}
.mark{width:26px;height:26px;border-radius:50%;background:conic-gradient(#FF6B6B,#FFC24B,#5ED38F,#4BB7FF,#8E6BFF,#FF6B6B)}
.dev{background:rgba(255,255,255,.5)}.dev .on{background:#fff;box-shadow:0 2px 8px rgba(60,40,120,.12)}
.btn{background:rgba(255,255,255,.6);border:1px solid rgba(255,255,255,.9)}.btn.cta{background:#14121F;color:#fff;border:0;box-shadow:0 10px 24px -10px rgba(20,18,31,.6)}
.panel{background:transparent}
.card{background:rgba(255,255,255,.62);backdrop-filter:blur(24px);border:1px solid rgba(255,255,255,.9);box-shadow:0 10px 30px -18px rgba(60,40,120,.35)}
.num{background:#14121F;color:#fff}.inf{background:rgba(20,18,31,.06);color:#5A5670}
.c-seg{background:rgba(20,18,31,.05)}.c-seg .on{background:#fff;font-weight:700;box-shadow:0 2px 6px rgba(60,40,120,.12)}
.c-chips span{background:rgba(255,255,255,.7)}.c-chips .on{background:#14121F;color:#fff}
.trk{background:rgba(20,18,31,.1)}.trk i{background:linear-gradient(90deg,#FF6B6B,#FFC24B,#5ED38F,#4BB7FF)}.trk b{background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25)}
.c-tg i{background:rgba(20,18,31,.14)}.c-tg i.on{background:#8E6BFF}
.stage{background:transparent}
.pill{background:rgba(255,255,255,.7);border:1px solid #fff}.peek{background:rgba(255,255,255,.5);border:1px solid rgba(20,18,31,.15)}
.device{background:#14121F;box-shadow:0 40px 90px -30px rgba(60,40,120,.55)}
.strip{position:absolute;top:0;bottom:0;overflow:hidden;border-right:2px solid rgba(255,255,255,.9)}
.strip .smp{width:836px;right:auto}
.strip .lbl{position:absolute;bottom:10px;left:10px;font:700 10px 'Manrope';padding:4px 8px;border-radius:99px;background:rgba(20,18,31,.82);color:#fff;z-index:2;white-space:nowrap}
""", header_html(), panel_html(), f"""<section class="stage"><div class="bar">{pills(['Compare 5 kinds of colour vision'])}<span class="peek">Show original</span></div>
<div class="view"><div class="device"><div class="scr">{''.join(f'<div class="strip" style="left:{i*167.2}px;width:{167.2 if i<4 else 168}px"><div class="smp-wrap" style="position:absolute;inset:0;left:{-i*167.2}px;width:836px">{sample()}</div><span class="lbl">{n}</span></div>'.replace('class="smp ', f'style="filter:{f}" class="smp ') for i,(n,f) in enumerate([('Typical','none'),('Deutan','url(#deutan)'),('Protan','url(#protan)'),('Tritan','url(#tritan)'),('No colour','url(#achro)')]))}</div></div></div></section>""",
 'Soft colour light and frosted glass. The preview splits into strips, one per kind of colour vision, side by side.')

for k, html in themes.items():
    (OUT / f'{k}.html').write_text(html)
print('ok', list(themes))
