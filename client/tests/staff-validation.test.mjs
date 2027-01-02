import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePreviewFiles, validateJobDate, nextJobStatus } from '../src/staff/validation.js';
const file = (name = 'preview.png', type = 'image/png', size = 1024) => ({ name, type, size });
test('upload accepts JPEG/PNG including exact 5 MiB and uppercase extensions', () => {
  for (const value of [
    file(),
    file('preview.JPG', 'image/jpeg', 1),
    file('preview.jpeg', 'image/jpeg', 5242880),
  ])
    assert.equal(validatePreviewFiles([value]), true);
});
test('upload rejects missing, multiple, empty and oversized files before HTTP', () => {
  for (const files of [
    undefined,
    [],
    [file(), file()],
    [file('empty.png', 'image/png', 0)],
    [file('large.png', 'image/png', 5242881)],
  ])
    assert.equal(typeof validatePreviewFiles(files), 'string');
});
test('upload rejects unsupported types, extension mismatches and unsafe names', () => {
  for (const value of [
    file('bad.svg', 'image/svg+xml'),
    file('bad.pdf', 'application/pdf'),
    file('bad.png', 'image/jpeg'),
    file('x.jpeg', 'image/png'),
    file('../escape.png'),
    file('dir\\x.png'),
    file('a\u0000.png'),
    file('x'.repeat(101) + '.png'),
    file('a.png', ''),
    file(''),
  ])
    assert.equal(typeof validatePreviewFiles([value]), 'string', value.name);
});
test('date filter accepts blank/all and real calendar days only', () => {
  for (const value of ['', '2026-10-24', '2028-02-29']) assert.equal(validateJobDate(value), true);
  for (const value of ['2026-02-30', '2026-02-29', '24/10/2026', '2026-13-01', 'x'])
    assert.equal(typeof validateJobDate(value), 'string');
});
test('job statuses advance one step and completed has no further transition', () => {
  assert.equal(nextJobStatus('Chưa thực hiện'), 'Đang thực hiện');
  assert.equal(nextJobStatus('Đang thực hiện'), 'Hoàn thành');
  assert.equal(nextJobStatus('Hoàn thành'), null);
  assert.equal(nextJobStatus('unknown'), null);
});

test('date filter rejects native invalid or incomplete entries reported as an empty value', () => {
  assert.equal(typeof validateJobDate('', true), 'string');
});
