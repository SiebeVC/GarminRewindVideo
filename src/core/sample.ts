import type {Activity, LatLng, Sport} from './types';

const DAY = 86400000;
const HOUR = 3600000;

/** Seeded generator, so the demo video is the same on every frame and every run. */
const rng = (seed: number) => () => {
	seed |= 0;
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const sampleRoute = (r: () => number): LatLng[] => {
	const n = 420;
	const phase = r() * 6;
	return Array.from({length: n}, (_, i) => {
		const th = (i / (n - 1)) * Math.PI * 2;
		const radius =
			1 + 0.28 * Math.sin(3 * th + phase) + 0.12 * Math.sin(7 * th + 1) + 0.05 * Math.sin(17 * th);
		return [51.05 + 0.32 * radius * Math.sin(th), 3.72 + 0.5 * radius * Math.cos(th)];
	});
};

export const sampleActivities = (): Activity[] => {
	const r = rng(2026);
	const activities: Activity[] = [];
	const start = Date.UTC(2026, 0, 1);
	const end = Date.UTC(2026, 11, 9);

	for (let d = start; d <= end; d += DAY) {
		const date = new Date(d);
		const month = date.getUTCMonth();
		const weekday = date.getUTCDay();
		const dayOfYear = (d - start) / DAY;
		if (dayOfYear >= 38 && dayOfYear < 49) continue; // winter break
		const weekend = weekday === 0 || weekday === 6;
		const chance =
			0.5 +
			0.3 * Math.sin((Math.PI * month) / 11) +
			(weekend ? 0.15 : 0) +
			(dayOfYear >= 150 && dayOfYear < 178 ? 0.6 : 0);
		if (r() > chance) continue;

		const x = r();
		const summer = month >= 4 && month <= 8;
		const type: Sport =
			x < 0.5 ? 'run' : x < (summer && weekend ? 0.85 : 0.72) ? 'ride' : x < 0.8 ? 'swim' : x < 0.9 ? 'hike' : 'other';

		let distance = 0;
		let timerTime: number;
		let ascent = 0;
		let hr: number;
		if (type === 'run') {
			distance = (weekday === 0 ? 16 + r() * 10 : 5 + r() * 8) * 1000;
			timerTime = (distance / 1000) * (300 + r() * 40);
			ascent = (distance / 1000) * (4 + r() * 8);
			hr = 148 + r() * 12;
		} else if (type === 'ride') {
			distance = (weekend ? 60 + r() * 50 : 28 + r() * 25) * 1000;
			timerTime = distance / (7 + r() * 1.4);
			ascent = (distance / 1000) * (6 + r() * 9);
			hr = 132 + r() * 12;
		} else if (type === 'swim') {
			distance = 1500 + r() * 1500;
			timerTime = (distance / 100) * (110 + r() * 20);
			hr = 128 + r() * 10;
		} else if (type === 'hike') {
			distance = (7 + r() * 12) * 1000;
			timerTime = distance / 1.3;
			ascent = (distance / 1000) * (25 + r() * 40);
			hr = 108 + r() * 10;
		} else {
			timerTime = 2400 + r() * 1800;
			hr = 112 + r() * 14;
		}

		activities.push({
			start: d + (7 + Math.floor(r() * 11)) * HOUR,
			type,
			distance,
			timerTime,
			ascent,
			kcal: (timerTime / 60) * (hr / 14),
			avgHr: hr,
			maxHr: Math.min(191, Math.round(hr + 20 + r() * 15)),
		});
	}

	activities.push(
		{start: Date.UTC(2026, 3, 19, 9), type: 'run', distance: 42195, timerTime: 12520, ascent: 96, kcal: 2840, avgHr: 163, maxHr: 186},
		{start: Date.UTC(2026, 5, 13, 8), type: 'ride', distance: 162400, timerTime: 20892, ascent: 2140, kcal: 4310, avgHr: 139, maxHr: 178, route: sampleRoute(r)},
		{start: Date.UTC(2026, 9, 4, 10), type: 'run', distance: 10000, timerTime: 2591, ascent: 22, kcal: 690, avgHr: 172, maxHr: 191},
	);

	return activities.sort((a, b) => a.start - b.start);
};
