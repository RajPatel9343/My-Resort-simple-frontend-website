#!/usr/bin/env python3
"""Repeatable standard-library static release audit for the My Resort site."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse, unquote
import re, sys

ROOT = Path(__file__).resolve().parent
ERRORS = []
WARNINGS = []

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.refs = []
        self.meta = set()
        self.title = False
        self.in_title = False
        self.images = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'): self.ids.append(a['id'])
        if tag in ('a', 'link', 'script', 'img', 'source'):
            key = 'href' if tag in ('a', 'link') else 'src'
            if a.get(key): self.refs.append(a[key])
        if tag == 'meta':
            if a.get('name'): self.meta.add(a['name'].lower())
            if a.get('property'): self.meta.add(a['property'].lower())
        if tag == 'img': self.images.append(a)
        if tag == 'title': self.in_title = True
    def handle_endtag(self, tag):
        if tag == 'title': self.in_title = False

html_files = sorted(ROOT.glob('*.html'))
all_ids = {}
for page in html_files:
    parser = PageParser()
    try: parser.feed(page.read_text(encoding='utf-8'))
    except Exception as exc:
        ERRORS.append(f'{page.name}: HTML parser error: {exc}')
        continue
    duplicates = sorted({x for x in parser.ids if parser.ids.count(x) > 1})
    if duplicates: ERRORS.append(f'{page.name}: duplicate IDs: {", ".join(duplicates)}')
    all_ids[page.name] = set(parser.ids)
    source = page.read_text(encoding='utf-8')
    if '<title>' not in source.lower(): ERRORS.append(f'{page.name}: missing title')
    if 'name="viewport"' not in source.lower(): ERRORS.append(f'{page.name}: missing viewport metadata')
    if 'name="description"' not in source.lower(): WARNINGS.append(f'{page.name}: missing description metadata')
    if page.name != '404.html' and 'script.js' not in source: ERRORS.append(f'{page.name}: script.js not linked')
    for image in parser.images:
        if not image.get('alt', '').strip(): WARNINGS.append(f'{page.name}: image missing alt text')
    for ref in parser.refs:
        ref = ref.strip()
        if not ref or ref.startswith(('http://','https://','mailto:','tel:','data:','javascript:')): continue
        parsed = urlparse(ref)
        target_name = unquote(parsed.path)
        if target_name:
            target = (page.parent / target_name).resolve()
            if not target.exists(): ERRORS.append(f'{page.name}: missing local reference {ref}')
            elif parsed.fragment and target.suffix.lower() == '.html':
                try:
                    target_parser = PageParser(); target_parser.feed(target.read_text(encoding='utf-8'))
                    if unquote(parsed.fragment) not in target_parser.ids:
                        ERRORS.append(f'{page.name}: broken fragment {ref}')
                except Exception: pass
        elif parsed.fragment and parsed.fragment not in parser.ids:
            ERRORS.append(f'{page.name}: broken same-page fragment #{parsed.fragment}')

js = ROOT/'script.js'
css = ROOT/'style.css'
if not js.exists(): ERRORS.append('script.js missing')
if not css.exists(): ERRORS.append('style.css missing')
else:
    css_text = css.read_text(encoding='utf-8')
    if css_text.count('{') != css_text.count('}'): ERRORS.append('CSS brace count mismatch')

checks = {
    'Small Room price': '₹3,500',
    'Big Room price': '₹5,000',
    'Large Room price': '₹7,500',
    'contact email': 'myresort@gmail.com',
    'contact phone': '+91 12345 67890',
    'location': 'Indore, Madhya Pradesh, India',
}
combined = '\n'.join(p.read_text(encoding='utf-8') for p in html_files)
for label, value in checks.items():
    if value not in combined: ERRORS.append(f'required content missing: {label} ({value})')

print(f'HTML pages checked: {len(html_files)}')
print(f'Images checked: {sum(1 for p in html_files for _ in re.finditer(r"<img\b", p.read_text(encoding="utf-8"), re.I))}')
for item in WARNINGS: print('WARNING:', item)
for item in ERRORS: print('ERROR:', item)
print(f'Result: {len(ERRORS)} error(s), {len(WARNINGS)} warning(s)')
sys.exit(1 if ERRORS else 0)
