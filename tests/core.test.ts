import {zipSync} from 'fflate';
import {describe, expect, it} from 'vitest';
import {parseFit} from '../src/core/fit';
import {importFiles, mergeImports} from '../src/core/import';
import {sampleActivities} from '../src/core/sample';
import {persona} from '../src/core/persona';
import {computeStats} from '../src/core/stats';
import type {Activity} from '../src/core/types';
import {hasGoals, NOBODY} from '../src/video/personal';
import {buildAtlas, MAP_HEIGHT} from '../src/video/atlas';
import {partialRoute, projectRoute, trimRoute} from '../src/video/route';
import {scenesFor} from '../src/video/timing';
import {buildFit} from './fitBuilder';

const source = (name: string, bytes: Uint8Array) => ({name, read: async () => bytes});

const activity = (over: Partial<Activity>): Activity => ({
	start: Date.UTC(2026, 0, 1, 8),
	type: 'run',
	distance: 10000,
	timerTime: 3000,
	ascent: 50,
	kcal: 500,
	avgHr: 150,
	maxHr: 180,
	...over,
});

describe('parseFit', () => {
	it('reads the session totals', () => {
		const [a] = parseFit(buildFit({start: '2026-05-01T08:00:00Z', sport: 2, distance: 42000, time: 5400, ascent: 600}));
		expect(a).toMatchObject({type: 'ride', distance: 42000, timerTime: 5400, ascent: 600, kcal: 300, avgHr: 150});
		expect(a.start).toBe(Date.parse('2026-05-01T08:00:00Z'));
	});

	it('uses the local time stored in the file', () => {
		const [a] = parseFit(buildFit({start: '2025-12-31T23:30:00Z', utcOffset: 1}));
		expect(new Date(a.start).getUTCFullYear()).toBe(2026);
	});

	it('reads the GPS track and heart-rate samples', () => {
		const points = Array.from({length: 40}, (_, i): [number, number] => [51 + i / 1000, 3.7]);
		const [a] = parseFit(buildFit({start: '2026-05-01T08:00:00Z', points}));
		expect(a.route).toHaveLength(40);
		expect(a.route![0][0]).toBeCloseTo(51, 5);
		expect(a.hrSeconds).toEqual({150: 39});
	});

	it('rejects damaged files', () => {
		const good = buildFit({start: '2026-05-01T08:00:00Z'});
		const flipped = good.slice();
		flipped[30] ^= 0xff;
		expect(() => parseFit(flipped)).toThrow('Checksum');
		expect(() => parseFit(good.slice(0, 40))).toThrow('truncated');
		expect(() => parseFit(new Uint8Array(100))).toThrow('Not a FIT file');
	});
});

describe('importFiles', () => {
	it('reads nested zips, skips duplicates and damaged files', async () => {
		const first = buildFit({start: '2026-05-01T08:00:00Z'});
		const second = buildFit({start: '2026-05-02T08:00:00Z'});
		const inner = zipSync({'a.fit': first, 'b.FIT': second});
		const outer = zipSync({'inner.zip': inner, 'notes.txt': new Uint8Array(3)});
		const result = await importFiles([
			source('export.zip', outer),
			source('copy.fit', first),
			source('broken.fit', new Uint8Array(50)),
			source('broken.zip', new Uint8Array(50)),
			source('photo.jpg', new Uint8Array(50)),
		]);
		expect(result.activities).toHaveLength(2);
		expect(result.duplicates).toBe(1);
		expect(result.damaged).toBe(2);
		expect(result.fitFiles).toBe(4);
	});
});

describe('several zip files', () => {
	const first = buildFit({start: '2026-05-01T08:00:00Z'});
	const second = buildFit({start: '2026-05-02T08:00:00Z'});
	const third = buildFit({start: '2026-05-03T08:00:00Z'});

	it('reads them in one go, past a broken one', async () => {
		const result = await importFiles([
			source('one.zip', zipSync({'a.fit': first})),
			source('broken.zip', new Uint8Array(50)),
			source('two.zip', zipSync({'a.fit': first, 'b.fit': second})),
		]);
		expect(result.activities).toHaveLength(2);
		expect(result).toMatchObject({fitFiles: 3, damaged: 1, duplicates: 1});
	});

	it('combines a later upload with the earlier one', async () => {
		const one = await importFiles([source('one.zip', zipSync({'a.fit': first, 'b.fit': second}))]);
		const two = await importFiles([source('two.zip', zipSync({'b.fit': second, 'c.fit': third}))]);
		const all = mergeImports(mergeImports(null, one), two);
		expect(all.activities).toHaveLength(3);
		expect(all).toMatchObject({fitFiles: 4, damaged: 0, duplicates: 1});
	});
});

describe('computeStats', () => {
	it('adds up only the chosen year', () => {
		const stats = computeStats(
			[activity({}), activity({start: Date.UTC(2026, 0, 2, 8)}), activity({start: Date.UTC(2025, 5, 1)})],
			2026,
		)!;
		expect(stats).toMatchObject({count: 2, distance: 20000, timerTime: 6000, activeDays: 2, daysElapsed: 2});
		expect(stats.streak.days).toBe(2);
		expect(computeStats([activity({})], 2024)).toBeNull();
	});

	it('counts all days of a leap year', () => {
		const stats = computeStats([activity({start: Date.UTC(2028, 11, 31, 8)})], 2028)!;
		expect(stats.daysElapsed).toBe(366);
	});

	it('finds the longest streak across a gap', () => {
		const days = [1, 2, 4, 5, 6, 9];
		const stats = computeStats(
			days.map((d) => activity({start: Date.UTC(2026, 2, d, 8)})),
			2026,
		)!;
		expect(stats.streak).toEqual({days: 3, from: Date.UTC(2026, 2, 4), to: Date.UTC(2026, 2, 6)});
	});

	it('keeps the route and its numbers together', () => {
		const route: [number, number][] = [
			[51, 3],
			[51.1, 3],
		];
		const stats = computeStats(
			[activity({timerTime: 9000, distance: 100}), activity({start: Date.UTC(2026, 0, 2), distance: 7000, route})],
			2026,
		)!;
		expect(stats.effort.distance).toBe(100);
		expect(stats.routeActivity?.distance).toBe(7000);
	});

	it('puts heart-rate time in zones and marks estimates', () => {
		const sampled = computeStats([activity({hrSeconds: {190: 3600, 100: 1800, 80: 600}})], 2026, 200)!;
		expect(sampled.zones).toEqual([0.5, 0, 0, 0, 1]);
		expect(sampled.zonesEstimated).toBe(false);
		expect(computeStats([activity({})], 2026)!.zonesEstimated).toBe(true);
	});

	it('works for the sample year', () => {
		const stats = computeStats(sampleActivities(), 2026)!;
		expect(stats.count).toBeGreaterThan(200);
		expect(stats.routeActivity).not.toBeNull();
		expect(stats.bests).toHaveLength(4);
	});
});

describe('route', () => {
	const points = Array.from({length: 101}, (_, i): [number, number] => [51 + i * 0.001, 3]);

	it('removes both ends', () => {
		const trimmed = trimRoute(points, 500);
		expect(trimmed[0][0]).toBeGreaterThanOrEqual(51.0045);
		expect(trimmed.at(-1)![0]).toBeLessThanOrEqual(51.0955);
		expect(trimRoute(points.slice(0, 5), 500)).toHaveLength(0);
	});

	it('draws part of a track', () => {
		const route = projectRoute(points);
		const half = partialRoute(route, 0.5);
		expect(half.at(-1)![1]).toBeCloseTo(500, 0);
		expect(partialRoute(route, 0)).toHaveLength(1);
		expect(partialRoute(route, 1).at(-1)![1]).toBeCloseTo(route.points.at(-1)![1], 5);
	});
});

describe('personal', () => {
	it('names the athlete type after the strongest habit', () => {
		// Saturdays at 7:00
		const mornings = Array.from({length: 10}, (_, i) => activity({start: Date.UTC(2026, 0, 3 + i * 7, 7)}));
		const stats = computeStats([...mornings, activity({start: Date.UTC(2026, 11, 28, 12)})], 2026)!;
		expect(stats.habits.early).toBeCloseTo(10 / 11);
		expect(persona(stats).title).toBe('Early Bird');
		expect(stats.split[0].distance).toBe(110000);
	});

	it('adds the goals scene only when there is a goal, keeping cuts on the beat', () => {
		expect(hasGoals(NOBODY)).toBe(false);
		expect(hasGoals({...NOBODY, nextGoal: '  '})).toBe(false);
		expect(hasGoals({...NOBODY, goals: {...NOBODY.goals, run: 1000}})).toBe(true);
		expect(scenesFor(true)).toHaveLength(scenesFor(false).length + 1);
		expect(scenesFor(true).every((s) => Number.isInteger(s.start * 2))).toBe(true);
	});
});

describe('atlas', () => {
	const track = (lat: number, lng: number): [number, number][] =>
		Array.from({length: 100}, (_, i) => [lat + i / 1000, lng]);

	it('maps the busiest area and counts the tracks elsewhere', () => {
		const atlas = buildAtlas([track(40, 10), track(51, 3.7), track(51.05, 3.75)], false);
		expect(atlas.tracks).toHaveLength(2);
		expect(atlas.elsewhere).toBe(1);
	});

	it('leaves out long trips and fills the map with the rest', () => {
		const long = Array.from({length: 10}, (_, i): [number, number] => [51 + i / 10, 3.7]);
		const atlas = buildAtlas([...Array.from({length: 12}, () => track(51, 3.7)), long], false);
		expect(atlas.tracks).toHaveLength(12);
		expect(atlas.elsewhere).toBe(1);
		const ys = atlas.tracks.flat().map((p) => p[1]);
		expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
		expect(Math.max(...ys)).toBeLessThanOrEqual(MAP_HEIGHT);
		expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(MAP_HEIGHT * 0.9);
	});

	it('cuts a different length off each track when hiding route ends', () => {
		const [a, b] = buildAtlas([track(51, 3.7), track(51, 3.7)], true).tracks;
		expect(a.length).toBeLessThan(100);
		expect(b.length).toBeLessThan(a.length);
	});
});
