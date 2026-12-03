import json, base64, mimetypes
from pathlib import Path
r = Path(__file__).resolve().parents[1]
p = json.loads((r/'projects/cnc-6040.json').read_text())
photos = {}
for e in p['evidence']:
    f = r/e['file']
    if not f.is_file():
        print('Evidence not present in this checkout:', e['file'])
        continue
    mime = mimetypes.guess_type(f.name)[0] or 'application/octet-stream'
    photos[e['id']] = 'data:'+mime+';base64,'+base64.b64encode(f.read_bytes()).decode()
def embed(o):
    return json.dumps(o, separators=(',', ':'), ensure_ascii=False).replace('<', '\\u003c')
(r/'index.html').write_text((r/'index.template.html').read_text().replace('__SEED__',embed(p)).replace('__PHOTOS__',embed(photos)))
