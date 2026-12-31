"""Збирає автономний застосунок у корінь репозиторію з src/index.html та src/app/."""
import hashlib, json, pathlib, re, shutil

R = pathlib.Path(__file__).resolve().parent.parent
S, A = R / 'src', R / 'src' / 'app'
h = (S / 'index.html').read_text()


def sub(a, b):
    global h
    assert h.count(a) == 1, f'{h.count(a)} збігів: {a[:70]}'
    h = h.replace(a, b)


sub('width=device-width,initial-scale=1"', 'width=device-width,initial-scale=1,viewport-fit=cover"')
h, n = re.subn(r'<meta name="claude:search"[^>]*>', '''<meta name="tj-ver" content="__HASH__"><meta name="robots" content="noindex"><meta name="theme-color" content="#1d1e20">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Тренування"><meta name="apple-mobile-web-app-status-bar-style" content="black">''', h)
assert n == 1
h, n = re.subn(r'@font-face\{[^}]*\}\n', '', h)
assert n == 1
sub('</style></head>', '''/* вирізи екрана iPhone */
header,main{padding-left:max(clamp(16px,4vw,40px),env(safe-area-inset-left));padding-right:max(clamp(16px,4vw,40px),env(safe-area-inset-right))}
body{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);-webkit-text-size-adjust:100%;overscroll-behavior-y:none}
html.bd body{padding-bottom:0}html.bd main{padding:0}.tb{bottom:calc(12px + env(safe-area-inset-bottom))}#toast,#rest{margin-bottom:env(safe-area-inset-bottom)}
#dlg{padding-top:max(16px,env(safe-area-inset-top));padding-bottom:max(16px,env(safe-area-inset-bottom))}
</style></head>''')
sub('<script>\n{', '<script src="app.js"></script>\n<script>\n{')
sub('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'xlsx.full.min.js')

for f in ('app.js', 'xlsx.full.min.js', 'icon-180.png', 'icon-192.png', 'icon-512.png'):
    shutil.copyfile(A / f, R / f)
icons = [{'src': f'icon-{s}.png', 'sizes': f'{s}x{s}', 'type': 'image/png', 'purpose': p} for s in (192, 512) for p in ('any', 'maskable')]
(R / 'manifest.webmanifest').write_text(json.dumps({'name': 'Журнал тренувань', 'short_name': 'Тренування', 'lang': 'uk', 'id': './', 'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#1d1e20', 'theme_color': '#1d1e20', 'icons': icons}, ensure_ascii=False, indent=1))
files = ['app.js', 'xlsx.full.min.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']
sw = (A / 'sw.js').read_text()
d = hashlib.sha256(h.encode() + sw.encode() + b''.join((R / f).read_bytes() for f in files)).hexdigest()[:12]
(R / 'index.html').write_text(h.replace('__HASH__', d))
(R / 'sw.js').write_text(sw.replace('__HASH__', d).replace('__FILES__', json.dumps(['./'] + files)))
(R / '.nojekyll').touch()
print('версія', d)
