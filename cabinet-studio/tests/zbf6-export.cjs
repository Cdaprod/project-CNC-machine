// Offline Studio manufacturing manifest UI and syntax regression.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
for (const name of ['index.template.html', 'index.html']) {
  const html = fs.readFileSync(path.join(root, name), 'utf8');
  assert.match(html, /function zbf6ManufacturingDialog\(\)/);
  assert.match(html, /id="expZbf6"/);
  assert.match(html, /zbf6Manufacturing=copy\(draft\)/);
  assert.match(html, /schema_version:1,manufacturing:copy\(cfg\),labels:rows/);
  assert.match(html, /ZBF6_FIELDS\.map\(k=>r\[k\]\)/);
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
  for (const [, source] of scripts) {
    if (source.trim()) new vm.Script(source, {filename: name});
  }
}
console.log('Cabinet Studio ZBF6 manifest exports and script syntax valid');
