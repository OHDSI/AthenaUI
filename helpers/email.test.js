const assert = require('node:assert/strict');
const test = require('node:test');
const { emailError } = require('../src/services/email.ts');

test('registration, recovery and sharing accept ASCII addresses including aliases', () => {
  for (const address of ['first.last+athena@example.org', "o'brien@example.org", 'a@xn--bcher-kva.example']) {
    assert.equal(emailError(address), undefined);
  }
});

test('unsupported email characters are rejected without rewriting the address', () => {
  for (const address of ['josé@example.org', 'test@bücher.example', '"é"@example.org', 'user\u200b@example.org']) {
    assert.match(emailError(address), /ASCII/);
  }
});

test('invalid mailbox syntax is rejected', () => {
  for (const address of ['bad', 'a..b@example.org', 'a@example.org,b@example.org', 'a@-example.org', 'a'.repeat(65) + '@example.org']) {
    assert.ok(emailError(address));
  }
});
