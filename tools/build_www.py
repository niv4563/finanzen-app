#!/usr/bin/env python3
"""Baut den Web-Teil der Android-App nach www/.
Aufruf: python3 tools/build_www.py web <version> <kanal: direct|play|ios|web> [<github owner/repo>] [<build-nr>]
Kopiert NUR die App-Dateien – niemals persönliche Daten (z. B. Finanzen_Daten.json)."""
import json, re, shutil, sys, pathlib
src, version, channel = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3]
repo = sys.argv[4] if len(sys.argv) > 4 else ''
build = sys.argv[5] if len(sys.argv) > 5 else ''
assert re.fullmatch(r'\d+\.\d+\.\d+', version), 'Version muss so aussehen: 1.2.3'
assert channel in ('direct', 'play', 'web', 'ios')
assert repo == '' or re.fullmatch(r'[\w.-]+/[\w.-]+', repo)
out = pathlib.Path(__file__).resolve().parent.parent / 'www'
shutil.rmtree(out, ignore_errors=True); out.mkdir()
# app.css + Ergänzungen (app2.css, …) werden zu einer Datei zusammengesetzt
(out / 'app.css').write_text(''.join(p.read_text(encoding='utf-8') + '\n' for p in sorted(src.glob('app*.css'))), encoding='utf-8')
# Erkennung von Rechnungen: Bibliotheken liegen LOKAL in der App (kein Nachladen aus dem Internet)
nm = out.parent / 'node_modules'
vendor = {
    'jsqr/dist/jsQR.js': 'vendor/jsQR.js',
    # QR-Code anzeigen (Web-Anmeldung vom Handy): qrcode-generator, MIT
    'qrcode-generator/dist/qrcode.js': 'vendor/qrcode.js',
    'tesseract.js/dist/tesseract.min.js': 'vendor/tesseract/tesseract.min.js',
    'tesseract.js/dist/worker.min.js': 'vendor/tesseract/worker.min.js',
    'tesseract.js-core/tesseract-core-lstm.wasm.js': 'vendor/tesseract/tesseract-core-lstm.wasm.js',
    'tesseract.js-core/tesseract-core-simd-lstm.wasm.js': 'vendor/tesseract/tesseract-core-simd-lstm.wasm.js',
    'tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js': 'vendor/tesseract/tesseract-core-relaxedsimd-lstm.wasm.js',
    '@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz': 'vendor/tesseract/lang/deu.traineddata.gz',
    # PDF lesen (Verträge, Rechnungen): Mozilla pdf.js – als .js abgelegt, damit jeder Server den richtigen Typ meldet
    'pdfjs-dist/build/pdf.min.mjs': 'vendor/pdf/pdf.min.js',
    'pdfjs-dist/build/pdf.worker.min.mjs': 'vendor/pdf/pdf.worker.min.js',
    # Schriften (SIL Open Font License, lokal – kein Nachladen aus dem Internet)
    '@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2': 'vendor/fonts/source-sans-3.woff2',
    '@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2': 'vendor/fonts/source-serif-4.woff2',
}
for a, b in vendor.items():
    assert (nm / a).is_file(), f'{a} fehlt – zuerst «npm install» ausführen'
    (out / b).parent.mkdir(parents=True, exist_ok=True); shutil.copy(nm / a, out / b)
for d in ['cmaps', 'standard_fonts']:
    shutil.copytree(nm / 'pdfjs-dist' / d, out / 'vendor' / 'pdf' / d)
for lic in ['@fontsource-variable/source-sans-3/LICENSE', '@fontsource-variable/source-serif-4/LICENSE']:
    if (nm / lic).is_file(): shutil.copy(nm / lic, out / 'vendor' / 'fonts' / (lic.split('/')[1] + '-LICENSE.txt'))
for lic in ['tesseract.js/LICENSE.md', 'tesseract.js-core/LICENSE', 'jsqr/LICENSE', 'pdfjs-dist/LICENSE']:
    if (nm / lic).is_file(): shutil.copy(nm / lic, out / 'vendor' / (lic.split('/')[0] + '-LICENSE.txt'))
(out / 'vendor' / 'qrcode-generator-LICENSE.txt').write_text('QR Code Generator for JavaScript\nCopyright (c) 2009 Kazuhiko Arase\nLicensed under the MIT license: https://opensource.org/licenses/MIT\nThe word "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.\n', encoding='utf-8')
# app.js wird aus web/js/01.js, 02.js, … zusammengesetzt (kleinere Dateien = einfacher zu prüfen und zu aktualisieren)
parts = sorted((src / 'js').glob('[0-9][0-9]*.js'))
assert parts, 'web/js/*.js fehlt'
(out / 'app.js').write_text(''.join(p.read_text(encoding='utf-8') for p in parts), encoding='utf-8')
# LifePilot-Server (optional): erlaubte Adressen kommen nur aus der Umgebungsvariable LIFEPILOT_ORIGINS
# (Leerzeichen-getrennt, z. B. "https://hub.beispiel.ch https://sc.beispiel.ch"). Ohne Angabe bleibt LifePilot aus.
import os
lp_origins = [o for o in os.environ.get('LIFEPILOT_ORIGINS', '').split() if o]
for o in lp_origins:
    assert re.fullmatch(r'https://[a-z0-9.-]+(:\d+)?|http://(127\.0\.0\.1|localhost)(:\d+)?', o), f'LIFEPILOT_ORIGINS: ungültige Adresse {o}'
info = {'version': version, 'channel': channel, 'repo': repo, 'build': build, 'lifepilot': lp_origins}
(out / 'build-info.js').write_text('window.APP_BUILD = Object.freeze(' + json.dumps(info) + ');\n', encoding='utf-8')
html = (src / 'index.html').read_text(encoding='utf-8')
csp = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; "
       "connect-src 'self' https://api.github.com https://rest.budgetbakers.com https://api.frankfurter.dev https://ntfy.sh https://securetoken.googleapis.com https://identitytoolkit.googleapis.com https://firestore.googleapis.com https://*.ts.net LPORIGINS; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; worker-src 'self'; manifest-src 'none'")
csp = csp.replace(' LPORIGINS', ''.join(' ' + o for o in lp_origins))
csp = csp.replace("script-src 'self';", "script-src 'self' 'wasm-unsafe-eval';")
html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="' + csp + '">\n<meta name="referrer" content="no-referrer">')
if channel == 'web':
    # Installierbare PC-/Windows-Version (PWA): Manifest, Symbole und Offline-Teil. Nur die Web-Version –
    # die Android-/iPhone-App braucht das nicht (dort bleibt manifest-src 'none').
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    from web_icons import write_icons
    icons = write_icons(out)
    manifest = {
        'name': 'Finanzen', 'short_name': 'Finanzen', 'id': './', 'start_url': './', 'scope': './',
        'description': 'Budget, Konten und Planung. Deine Daten bleiben verschlüsselt auf deinem Gerät.',
        'display': 'standalone', 'background_color': '#17325A', 'theme_color': '#17325A',
        'lang': 'de-CH', 'dir': 'ltr', 'categories': ['finance'],
        'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
                  {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
                  {'src': 'icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
    (out / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding='utf-8')
    shell = ['./', 'index.html', 'app.js', 'app.css', 'build-info.js', 'manifest.webmanifest', 'vendor/fonts/source-sans-3.woff2', 'vendor/fonts/source-serif-4.woff2'] + icons
    sw = (pathlib.Path(__file__).resolve().parent / 'sw_template.js').read_text(encoding='utf-8')
    optional = sorted(str(f.relative_to(out)).replace(chr(92), '/') for g in ('vendor/qrcode.js', 'vendor/jsQR.js', 'vendor/pdf/pdf.min.js', 'vendor/pdf/pdf.worker.min.js', 'vendor/tesseract/*.js', 'vendor/tesseract/lang/*') for f in out.glob(g) if f.is_file())
    sw = sw.replace('__OPTIONAL__', json.dumps(optional))
    sw = sw.replace('__CACHE__', json.dumps('finanzen-' + version + '-' + (build or '0'))).replace('__SHELL__', json.dumps(shell))
    (out / 'sw.js').write_text(sw, encoding='utf-8')
    html = html.replace("manifest-src 'none'", "manifest-src 'self'")
    assert '<link rel="manifest" href="manifest.webmanifest">' in html
else:
    html = re.sub(r'<link rel="(manifest|apple-touch-icon|icon)"[^>]*>\n?', '', html)
html = html.replace('<script src="app.js" defer></script>', '<script src="build-info.js"></script>\n<script src="app.js" defer></script>')
assert 'build-info.js' in html and 'Content-Security-Policy' in html
(out / 'index.html').write_text(html, encoding='utf-8')
leaks = [str(p) for p in out.rglob('*') if p.suffix in ('.json', '.csv', '.xlsx')]
assert not leaks, f'Persönliche Daten dürfen nicht in die App: {leaks}'
print(f'www gebaut: Version {version}, Kanal {channel}, Repo {repo or "-"}')
