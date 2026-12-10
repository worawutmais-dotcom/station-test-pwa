import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const worker = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');

test('service worker activates an update immediately', () => {
  assert.match(worker, /self\.skipWaiting\(\)/);
});

test('app reloads after a new service worker takes control', () => {
  assert.match(app, /controllerchange/);
});
