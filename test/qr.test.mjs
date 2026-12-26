// The QR code for pairing a phone. These drawings were read back with a real QR reader (Apple's Vision) when they were made; this notices when one changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { qr, qrSvg } from '../public/qr.js';

const print = (text) => createHash('sha256').update(qr(text).map((row) => row.map((on) => (on ? 1 : 0)).join('')).join('\n')).digest('hex').slice(0, 16);
test('the QR code is still the one a reader can read', () => {
  assert.equal(print('https://my-mac.tail1234.ts.net/#pair=ABCD2345'), '75d85166d420868c');
  assert.equal(print('x'), '55801751119e939b'); assert.equal(print('x'.repeat(106)), '28571cbdad171764');
  for (const [n, size] of [[17, 21], [18, 25], [32, 25], [53, 29], [78, 33], [106, 37]]) assert.equal(qr('x'.repeat(n)).length, size);
  assert.equal(qr('x'.repeat(107)), null); assert.equal(qrSvg('x'.repeat(107)), '', 'too long: the page still shows the code to type');
});
