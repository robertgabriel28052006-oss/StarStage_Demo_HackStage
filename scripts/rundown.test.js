import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRundown, clockLabel, parseClock, durationLabel, moveCue, startCue, finishCue } from '../src/rundown.js';

const make = () => ({ start: 23 * 3600 + 50 * 60, runtime: null, cues: [
  { id: 'a', timing: 'linked', duration: 900, status: 'ready' },
  { id: 'b', timing: 'linked', duration: 60, status: 'ready' },
  { id: 'c', timing: 'fixed', at: 86400 + 120, duration: 300, status: 'draft' },
] });
test('linked timings cross midnight without wrapping the actual day', () => {
  const rows = resolveRundown(make());
  assert.equal(rows[1].start, 86700);
  assert.equal(clockLabel(rows[1].start), '00:05:00 (+1 zi)');
  assert.equal(rows[2].gap, -240);
  assert.equal(rows[2].start, 86520);
});
test('duration changes flow through linked cues and preserve fixed anchors', () => {
  const input = make();
  input.cues[0].duration = 300;
  const rows = resolveRundown(input);
  assert.equal(rows[1].start, 86100);
  assert.equal(rows[2].start, 86520);
  assert.equal(rows[2].gap, 360);
});
test('cue order is immutable; invalid moves do nothing', () => {
  const input = make();
  const moved = moveCue(input, 'b', -1);
  assert.deepEqual(moved.cues.map((c) => c.id), ['b', 'a', 'c']);
  assert.deepEqual(input.cues.map((c) => c.id), ['a', 'b', 'c']);
  assert.equal(moveCue(input, 'a', -1), input);
  assert.equal(moveCue(input, 'missing', 1), input);
});
test('GO completes the previous cue and keeps actual timings after finishing', () => {
  const input = make();
  const first = startCue(input, 'a', 1000);
  const next = startCue(first, 'b', 91000);
  assert.equal(next.cues[0].actualEnd - next.cues[0].actualStart, 90000);
  assert.equal(next.cues[0].status, 'done');
  const done = finishCue(next, 100000);
  assert.equal(done.runtime, null);
  assert.equal(done.cues[1].actualStart, 91000);
  assert.equal(input.runtime, null);
  assert.equal(startCue(first, 'a', 5000), first);
});
test('time parsing keeps second precision and rejects malformed times', () => {
  assert.equal(parseClock('19:30:45'), 70245);
  assert.equal(parseClock('00:00'), 0);
  assert(Number.isNaN(parseClock('24:00')));
  assert(Number.isNaN(parseClock('12:99')));
  assert.equal(durationLabel(3661), '01:01:01');
  assert.equal(durationLabel(-61), '−00:01:01');
});
