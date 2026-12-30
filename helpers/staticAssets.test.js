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

test('the entry page includes the favicon, both font preloads and one script', () => {
  assert.match(html, /<link rel=icon href=\/favicon\.ico>/);
  assert.ok(readFileSync(path.join(dist, 'favicon.ico')).length > 0);
  assert.deepEqual(Array.from(html.matchAll(/as=font href=(\/fonts\/[^ >]+)/g), m => m[1]), [
    '/fonts/HelveticaNeue.woff2',
    '/fonts/Montserrat-SemiBold.woff2',
  ]);
  assert.equal((html.match(/<script\b/g) || []).length, 1);
  assert.doesNotMatch(html, /\{\{scriptUrl\}\}|<!-- entry-links -->|SRI:|<%/);
});
