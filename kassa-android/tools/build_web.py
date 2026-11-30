#!/usr/bin/env python3
"""Builds app/src/main/assets/www/index.html from web/kassa-calc.html (the same page as the web calculator).

- wraps the page in a full HTML document (the web version gets this skeleton from claude.ai);
- swaps CDN scripts and Google Fonts for the copies bundled in assets/www, so the app works offline.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'web' / 'kassa-calc.html').read_text(encoding='utf-8')
www = ROOT / 'app' / 'src' / 'main' / 'assets' / 'www'

src = re.sub(r'<link rel="preconnect"[^>]*>\n?', '', src)
src = re.sub(r'<link rel="stylesheet" href="https://fonts.googleapis.com[^>]*>', '<link rel="stylesheet" href="fonts/fonts.css">', src)
src = src.replace('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', 'lib/jszip.min.js')
src = src.replace('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js', 'lib/html2pdf.bundle.min.js')
src = src.replace('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', 'lib/pdf.min.js')
src = src.replace('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js', 'lib/pdf.worker.min.js')
src = src.replace('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'lib/xlsx.full.min.js')
assert 'cdnjs' not in src and 'googleapis' not in src

faces = []
for fam, file_fam, weights in (('IBM Plex Sans', 'ibm-plex-sans', (400, 600, 700)), ('IBM Plex Mono', 'ibm-plex-mono', (400, 500, 600))):
    for w in weights:
        for sub, rng in (('cyrillic', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'),
                         ('latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD')):
            f = f'{file_fam}-{sub}-{w}-normal.woff2'
            if (www / 'fonts' / f).exists():
                faces.append(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url({f}) format('woff2');unicode-range:{rng}}}")
(www / 'fonts' / 'fonts.css').write_text('\n'.join(faces) + '\n', encoding='utf-8')

head = ('<!doctype html><html lang="ru"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        '<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}'
        'body{margin:0;font:14px system-ui,-apple-system,Roboto,sans-serif}img{max-width:100%}[hidden]{display:none!important}'
        '*{-webkit-tap-highlight-color:transparent}</style></head><body>')
(www / 'index.html').write_text(head + src + '\n</body></html>\n', encoding='utf-8')
print('built', www / 'index.html')
