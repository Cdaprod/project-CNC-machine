import json, re, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

class SpindleModelTests(unittest.TestCase):
    def test_existing_spindle_wire_ids_migrate_to_physical_relay(self):
        p = json.loads((ROOT / 'projects/cnc-6040.json').read_text())
        html = (ROOT / 'index.html').read_text()
        self.assertEqual(json.loads(re.search(r'<script id="seed" type="application/json">(.*?)</script>', html, re.S).group(1)), p)
        parts = {c['id']: c for c in p['components']}
        self.assertEqual(parts['K2']['status'], 'removed')
        self.assertEqual(parts['KR01']['status'], 'planned')
        self.assertEqual([x['id'] for x in parts['VFD1']['pins'] if x['id'] in {"12V OUT","5V OUT","5V IN","10V IN","20mA IN","5V Fout","GND","FWD","REV","RST","D0/+","D1/-","D2/JOG","Lk","Lb","Lz"}],
            ["12V OUT","5V OUT","5V IN","10V IN","20mA IN","5V Fout","GND","FWD","REV","RST","D0/+","D1/-","D2/JOG","Lk","Lb","Lz"])
        wires = [w for w in p['connections'] if w['id'].startswith('W-VFD-')]
        self.assertEqual(len(wires), 5)
        self.assertEqual([w['id'] for w in wires], ['W-VFD-01','W-VFD-02','W-VFD-03','W-VFD-04','W-VFD-05'])
        for w in wires:
            self.assertEqual(w['status'], 'planned')
            self.assertEqual(w['conductorColor'], 'unknown')
            self.assertNotIn('K2', [w['from']['component'], w['to']['component']])
            for e in (w['from'], w['to']):
                self.assertIn(e['pin'], [t['id'] for t in parts[e['component']]['pins']])
        self.assertEqual(wires[-1]['condition'], 'KR01 energized')
        self.assertEqual(wires[-1]['kind'], 'internal')
        self.assertEqual(wires[-1]['from'], {'component':'KR01','pin':'11'})
        self.assertEqual(wires[-1]['to'], {'component':'KR01','pin':'14'})
        self.assertNotIn('RUN-EN', [x['id'] for x in parts['CTRL1']['pins']])
        template = (ROOT / 'index.template.html').read_text()
        self.assertIn("traceKR01",template)
        self.assertIn("traceKR02",template)
        self.assertIn("traceKR03",template)
        self.assertNotIn("id=\"traceK2\"",template)

if __name__ == '__main__':
    unittest.main()
