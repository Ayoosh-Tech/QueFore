import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateLocation, reportWeight, FRESH_WINDOW_MIN } from '../src/services/confidence.js';
import { recommendAlternatives } from '../src/services/alternatives.js';
import { confirmedCount } from '../src/services/reputation.js';

const NOW = Date.parse('2026-11-30T12:00:00Z');
const ago = (min) => new Date(NOW - min * 60000);
const rep = (queueLevel, minutesAgo, contributorKey, extra = {}) => ({
  queueLevel,
  createdAt: ago(minutesAgo),
  contributorKey,
  isAnonymous: true,
  estimatedWaitMinutes: null,
  ...extra
});

test('no reports gives unknown status and low confidence', () => {
  const s = evaluateLocation([], NOW);
  assert.equal(s.status, 'unknown');
  assert.equal(s.confidence, 'low');
});

test('reports older than the freshness window expire completely', () => {
  const s = evaluateLocation([rep('long', FRESH_WINDOW_MIN + 30, 'a')], NOW);
  assert.equal(s.status, 'unknown');
  assert.equal(reportWeight(rep('long', FRESH_WINDOW_MIN + 1, 'a'), NOW), 0);
});

test('a single contributor is low confidence', () => {
  const s = evaluateLocation([rep('long', 5, 'a')], NOW);
  assert.equal(s.status, 'long');
  assert.equal(s.confidence, 'low');
  assert.equal(s.confidenceReason, 'single_contributor');
});

test('repeated reports from one person do not inflate confidence', () => {
  const reports = [rep('long', 5, 'a'), rep('long', 10, 'a'), rep('long', 15, 'a'), rep('long', 20, 'a'), rep('long', 25, 'a')];
  const s = evaluateLocation(reports, NOW);
  assert.equal(s.independentContributors, 1);
  assert.equal(s.confidence, 'low');
});

test('four independent agreeing recent reports give high confidence', () => {
  const reports = [rep('long', 5, 'a'), rep('long', 10, 'b'), rep('long', 15, 'c'), rep('long', 20, 'd')];
  const s = evaluateLocation(reports, NOW);
  assert.equal(s.status, 'long');
  assert.equal(s.confidence, 'high');
});

test('split evidence is flagged as conflicting with low confidence', () => {
  const reports = [rep('short', 5, 'a'), rep('long', 10, 'b')];
  const s = evaluateLocation(reports, NOW);
  assert.equal(s.conflicting, true);
  assert.equal(s.confidence, 'low');
});

test('a tie resolves to the more crowded level, never hiding a long queue', () => {
  const reports = [rep('short', 5, 'a'), rep('long', 5, 'b')];
  const s = evaluateLocation(reports, NOW);
  assert.equal(s.status, 'long');
});

test('recent reports outweigh older ones', () => {
  const recent = reportWeight(rep('long', 5, 'a'), NOW);
  const older = reportWeight(rep('long', 150, 'a'), NOW);
  assert.ok(recent > older);
});

test('anonymous reports carry less weight than registered ones', () => {
  const anon = reportWeight(rep('long', 5, 'a', { isAnonymous: true }), NOW);
  const reg = reportWeight(rep('long', 5, 'a', { isAnonymous: false }), NOW);
  assert.ok(anon < reg);
});

test('alternatives never include unknown or stale locations as "short"', () => {
  const origin = { id: 'o', lat: 11.99, lng: 8.52, summary: evaluateLocation([rep('long', 5, 'a'), rep('long', 6, 'b'), rep('long', 7, 'c'), rep('long', 8, 'd')], NOW) };
  const candidates = [
    { id: 'unknown', name: 'Unknown', lat: 11.995, lng: 8.52, summary: evaluateLocation([], NOW) },
    { id: 'lone', name: 'Lone', lat: 11.995, lng: 8.52, summary: evaluateLocation([rep('short', 5, 'a')], NOW) }
  ];
  assert.deepEqual(recommendAlternatives(origin, candidates), []);
});

test('a medium-confidence, less crowded nearby location is recommended with reasons', () => {
  const origin = { id: 'o', lat: 11.99, lng: 8.52, summary: evaluateLocation([rep('long', 5, 'a'), rep('long', 6, 'b'), rep('long', 7, 'c'), rep('long', 8, 'd')], NOW) };
  const candidates = [
    { id: 'alt', name: 'Alt', lat: 11.992, lng: 8.521, summary: evaluateLocation([rep('short', 10, 'x'), rep('short', 20, 'y')], NOW) }
  ];
  const [rec] = recommendAlternatives(origin, candidates);
  assert.equal(rec.id, 'alt');
  assert.ok(rec.reasons.includes('shorter_queue'));
});

test('an origin with unknown status produces no "less crowded" recommendations', () => {
  const origin = { id: 'o', lat: 11.99, lng: 8.52, summary: evaluateLocation([], NOW) };
  const candidates = [{ id: 'alt', name: 'Alt', lat: 11.992, lng: 8.521, summary: evaluateLocation([rep('short', 5, 'x'), rep('short', 6, 'y')], NOW) }];
  assert.deepEqual(recommendAlternatives(origin, candidates), []);
});

test('reputation counts only reports matched by a different contributor', () => {
  const loc = 'L1';
  const mine = [{ location: loc, queueLevel: 'long', createdAt: ago(10), contributorKey: 'user:me' }];
  const others = [{ location: loc, queueLevel: 'long', createdAt: ago(12), contributorKey: 'anon:x' }];
  assert.equal(confirmedCount(mine, others), 1);
  const sameUser = [{ location: loc, queueLevel: 'long', createdAt: ago(12), contributorKey: 'user:me' }];
  assert.equal(confirmedCount(mine, sameUser), 0);
});

test('no_queue is a valid queue outcome and wins when it has the strongest evidence', () => {
  const reports = [rep('no_queue', 5, 'a'), rep('no_queue', 6, 'b'), rep('short', 7, 'c')];
  assert.equal(evaluateLocation(reports, NOW).status, 'no_queue');
});

test('editing a report refreshes its influence without changing its original createdAt', () => {
  const old = rep('long', 200, 'a', { updatedAt: ago(2) });
  assert.equal(reportWeight(old, NOW) > 0, true);
});
