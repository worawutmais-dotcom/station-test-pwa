import test from 'node:test';
import assert from 'node:assert/strict';
import { summariseRound } from '../report-metrics.js';

test('summariseRound separates pass, fail and N/A across RAT/service results', () => {
  const result = summariseRound([
    { test_results: { '5G': { VoL: 'Pass', VoNR: 'No Pass' }, '4G': { VoLTE: 'N/A' } } },
    { test_results: { '3G': { CSFB: 'Pass' } } },
  ]);
  assert.deepEqual(result, { pass: 2, fail: 1, na: 1, total: 4, passRate: 67 });
});
