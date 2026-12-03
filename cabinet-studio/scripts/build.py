import json,base64
from pathlib import Path
r=Path(__file__).resolve().parents[1]
p=json.loads((r/'projects/cnc-6040.json').read_text())
photos={e['id']:'data:image/jpeg;base64,'+base64.b64encode((r/e['file']).read_bytes()).decode() for e in p['evidence']}
def embed(o):return json.dumps(o,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
(r/'index.html').write_text((r/'index.template.html').read_text().replace('__SEED__',embed(p)).replace('__PHOTOS__',embed(photos)))
