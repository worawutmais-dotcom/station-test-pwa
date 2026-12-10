import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');

test('team sign-in does not use a browser prompt or legacy Google save copy', () => {
  assert.equal(source.includes("prompt('กรอกอีเมลสำหรับเข้าสู่ระบบทีม')"), false);
  assert.equal(source.includes('เมื่อตั้งค่า Google เรียบร้อยให้กดซิงก์'), false);
});

test('cloud evidence is loaded as real records and has a deletion path', () => {
  assert.equal(source.includes("fill('cloud')"), false);
  assert.equal(source.includes(".delete().eq('id', evidence.remoteId)"), true);
});
