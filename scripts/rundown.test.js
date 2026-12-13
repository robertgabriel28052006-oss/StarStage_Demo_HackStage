import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRundown, clockLabel, parseClock, durationLabel, moveCue, startCue, finishCue, replan, delayMinutes, cueStates, fixedConflict, responsibleOf } from '../src/rundown.js';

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

test('a plan edit clears the live-shift baseline instead of reporting it as a delay', () => {
  // A cue shifted live by 15 min, then moved 6 h later in planning: before the fix this read as +375 min.
  const shifted = { start: 19 * 3600, cues: [{ id: 'a', timing: 'fixed', at: 19 * 3600 + 900, duration: 600, planned: 19 * 3600, status: 'ready' }] };
  assert.equal(delayMinutes(resolveRundown(shifted)[0]), 15);
  const moved = replan({ ...shifted, cues: [{ ...shifted.cues[0], at: 25 * 3600 }] });
  assert.equal(moved.cues[0].planned, undefined);
  assert.equal(delayMinutes(resolveRundown(moved)[0]), 0);
  assert.equal(delayMinutes({ ...resolveRundown(shifted)[0], status: 'done' }), 0);
});
test('one LIVE, one NEXT; the rest QUEUED or DONE, and GO advances them', () => {
  const r = make();
  let s = cueStates(resolveRundown(r), null);
  assert.equal(s.live, null);
  assert.equal(s.next.id, 'a');
  assert.deepEqual(resolveRundown(r).map(s.stateOf), ['next', 'queued', 'queued']);
  const running = startCue(r, 'a', 1000);
  s = cueStates(resolveRundown(running), running.runtime.id);
  assert.deepEqual(resolveRundown(running).map(s.stateOf), ['live', 'next', 'queued']);
  const second = startCue(running, 'b', 2000);
  s = cueStates(resolveRundown(second), second.runtime.id);
  assert.deepEqual(resolveRundown(second).map(s.stateOf), ['done', 'live', 'next']);
  const last = startCue(second, 'c', 3000);
  s = cueStates(resolveRundown(last), last.runtime.id);
  assert.equal(s.next, null, 'no NEXT after the last cue');
  assert.equal(resolveRundown(last).filter((row) => s.stateOf(row) === 'live').length, 1);
});

test('an overrunning LIVE cue reports only the extra collision with the next fixed cue', () => {
  const r = { start: 0, runtime: { id: 'a', startedAt: 0 }, cues: [
    { id: 'a', timing: 'linked', duration: 600, status: 'ready' },
    { id: 'b', timing: 'linked', duration: 300, status: 'ready' },
    { id: 'c', timing: 'fixed', at: 1200, duration: 300, status: 'ready' },
  ] };
  const rows = resolveRundown(r);
  assert.equal(fixedConflict(rows, rows[0], 500), null, 'within duration');
  assert.equal(fixedConflict(rows, rows[0], 800), null, '300s slack absorbs 200s overrun');
  const hit = fixedConflict(rows, rows[0], 1000);
  assert.equal(hit.row.id, 'c');
  assert.equal(hit.seconds, 100);
});

test('responsible keeps name and production role; legacy role-only owners read as a role', () => {
  assert.deepEqual(responsibleOf({ owner: 'Stage manager' }), { name: '', role: 'Stage Manager' });
  assert.deepEqual(responsibleOf({ owner: 'Ana Pop', role: 'Showcaller' }), { name: 'Ana Pop', role: 'Showcaller' });
  assert.deepEqual(responsibleOf({ owner: '' }), { name: '', role: '' });
});
