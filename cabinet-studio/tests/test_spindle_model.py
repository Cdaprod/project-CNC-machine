import json, re, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
class SpindleModelTests(unittest.TestCase):
    def test_proposal_and_generated_seed(self):
        p = json.loads((ROOT / 'projects/cnc-6040.json').read_text())
        html = (ROOT / 'index.html').read_text()
        self.assertEqual(json.loads(re.search(r'<script id="seed" type="application/json">(.*?)</script>', html, re.S).group(1)), p)
        parts = {c['id']: c for c in p['components']}
        self.assertEqual([x['id'] for x in parts['VFD1']['pins']][-16:], ["12V OUT","5V OUT","5V IN","10V IN","20mA IN","5V Fout","GND","FWD","REV","RST","D0/+","D1/-","D2/JOG","Lk","Lb","Lz"])
        self.assertEqual(parts['K2']['status'], 'planned')
        wires = [w for w in p['connections'] if w['id'].startswith('W-VFD-')]
        self.assertEqual(len(wires), 5)
        for w in wires:
            self.assertEqual(w['status'], 'planned')
            self.assertEqual(w['conductorColor'], 'unknown')
            for e in (w['from'], w['to']):
                self.assertIn(e['pin'], [t['id'] for t in parts[e['component']]['pins']])
        self.assertEqual([w['condition'] for w in wires if w['kind'] == 'internal'], ['K2 closed'])
        template = (ROOT / 'index.template.html').read_text()
        self.assertIn("['nc','traceStart','traceK1','traceK2'])$(id).onchange", template)
        self.assertIn("traceK2:'K2 closed (assumed)'", template)
        self.assertNotIn('RUN-EN', [x['id'] for x in parts['CTRL1']['pins']])
if __name__ == '__main__':
    unittest.main()
