import test from 'node:test';
import assert from 'node:assert/strict';
import mediaId from '../media-id.js';

const { parseMediaSlot } = mediaId;

test('parses a station location-photo id into its numeric photo slot', () => {
  assert.deepEqual(parseMediaSlot('station-0-photo-2'), {
    kind: 'station', station: 0, slot: 2,
  });
});

test('parses a tower photo id into its numeric photo slot', () => {
  assert.deepEqual(parseMediaSlot('tower-25-0'), {
    kind: 'tower', site: 25, slot: 0,
  });
});

test('parses an Ookla photo id including RAT and slot', () => {
  assert.deepEqual(parseMediaSlot('ookla-4-5G-1'), {
    kind: 'ookla', station: 4, rat: '5G', slot: 1,
  });
});
