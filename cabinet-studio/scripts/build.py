import json, base64, mimetypes
from pathlib import Path
r = Path(__file__).resolve().parents[1]
p = json.loads((r/'projects/cnc-6040.json').read_text())
cache = r/'evidence/previews.json'
previews = json.loads(cache.read_text()) if cache.is_file() else {}
photos = {}
for e in p['evidence']:
    if e['file'] in previews:
        photos[e['id']] = previews[e['file']]
        continue
    f = r/e['file']
    if not f.is_file():
        print('Evidence not present in this checkout:', e['file'])
        continue
    mime = mimetypes.guess_type(f.name)[0] or 'application/octet-stream'
    photos[e['id']] = 'data:'+mime+';base64,'+base64.b64encode(f.read_bytes()).decode()
def embed(o):
    return json.dumps(o, separators=(',', ':'), ensure_ascii=False).replace('<', '\\u003c')
(r/'index.html').write_text((r/'index.template.html').read_text().replace('__ROUTER__', (r/'scripts/router.js').read_text()).replace('__GUIDE_RENDERER__', (r/'scripts/guide-renderer.js').read_text()).replace('__RAIL1_TRACE__', (r/'scripts/rail1-trace.js').read_text()).replace('__SEED__',embed(p)).replace('__PHOTOS__',embed(photos)))
