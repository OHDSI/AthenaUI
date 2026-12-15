const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const dist = path.resolve(__dirname, '../dist');
const html = readFileSync(path.join(dist, 'index.html'), 'utf8');

test('the production preload and stylesheet match the final emitted bytes', () => {
  const entries = Array.from(html.matchAll(/href=(\/app\.[a-f0-9]+\.(js|css)\S*) integrity=([^ >]+)/g));
  assert.deepEqual(entries.map(entry => entry[2]), ['js', 'css']);
  for (const [, url, type, integrity] of entries) {
    const bytes = readFileSync(path.join(dist, url.split('?')[0]));
    assert.equal(integrity, 'sha384-' + createHash('sha384').update(bytes).digest('base64'));
    if (type === 'js') assert.ok(html.includes('<script src=' + url + ' charset=UTF-8>'));
    if (type === 'css') {
      for (const [, font] of html.matchAll(/as=font href=(\/fonts\/[^ >]+)/g)) {
        assert.ok(bytes.includes(font));
        assert.ok(readFileSync(path.join(dist, font)).length > 0);
      }
    }
  }
});
