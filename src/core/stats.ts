import type {Activity, Highlight, LatLng, PersonalBest, Sport, YearStats} from './types';

const DAY = 86400000;

/** At most `limit` points, keeping both ends. */
const thin = (points: LatLng[], limit: number) =>
	points.length <= limit
		? points
		: Array.from({length: limit}, (_, i) => points[Math.round((i * (points.length - 1)) / (limit - 1))]);

const dayStart = (t: number) => Math.floor(t / DAY) * DAY;

export const availableYears = (activities: Activity[]) =>
	[...new Set(activities.map((a) => new Date(a.start).getUTCFullYear()))].sort((a, b) => b - a);

const maxBy = <T,>(items: T[], score: (item: T) => number): T | null =>
	items.reduce<T | null>((best, x) => (best === null || score(x) > score(best) ? x : best), null);

const highlight = (a: Activity): Highlight => ({
	type: a.type,
	start: a.start,
	distance: a.distance,
	timerTime: a.timerTime,
	ascent: a.ascent,
	avgHr: a.avgHr,
});

/** Spread an activity's time around its average heart rate when it has no samples. */
const estimateHr = (a: Activity): Record<number, number> => {
	const out: Record<number, number> = {};
	if (!a.avgHr) return out;
	for (let k = -3; k <= 3; k++) {
		const weight = Math.exp((-k * k) / 2) / 2.5066;
		const bpm = Math.round(a.avgHr + k * 7);
		out[bpm] = (out[bpm] ?? 0) + a.timerTime * weight;
	}

	return out;
};

const heartZones = (activities: Activity[], maxHrOverride: number | null) => {
	const maxHr = maxHrOverride || Math.max(0, ...activities.map((a) => a.maxHr ?? 0)) || 190;
	const zones = [0, 0, 0, 0, 0];
	let estimated = false;
	for (const a of activities) {
		if (!a.hrSeconds && a.avgHr) estimated = true;
		for (const [bpm, seconds] of Object.entries(a.hrSeconds ?? estimateHr(a))) {
			const fraction = Number(bpm) / maxHr;
			if (fraction < 0.5) continue;
			zones[Math.min(4, Math.floor((fraction - 0.5) * 10))] += seconds / 3600;
		}
	}

	return {zones, zonesEstimated: estimated};
};

export const computeStats = (
	all: Activity[],
	year: number,
	maxHrOverride: number | null = null,
): YearStats | null => {
	const activities = all
		.filter((a) => new Date(a.start).getUTCFullYear() === year)
		.sort((a, b) => a.start - b.start);
	if (!activities.length) return null;

	const totals = {distance: 0, timerTime: 0, ascent: 0, kcal: 0};
	const months: YearStats['months'] = Array.from({length: 12}, () => ({hours: 0, bySport: {}}));
	const sports = new Map<Sport, {hours: number; sessions: number; distance: number}>();
	const habits = {early: 0, late: 0, weekend: 0};
	/** minutes per day */
	const daily = new Map<number, number>();
	/** hours per week, keyed by Monday */
	const weeks = new Map<number, number>();

	for (const a of activities) {
		const date = new Date(a.start);
		const hours = a.timerTime / 3600;
		totals.distance += a.distance;
		totals.timerTime += a.timerTime;
		totals.ascent += a.ascent;
		totals.kcal += a.kcal;

		const month = months[date.getUTCMonth()];
		month.hours += hours;
		month.bySport[a.type] = (month.bySport[a.type] ?? 0) + hours;

		const sport = sports.get(a.type) ?? {hours: 0, sessions: 0, distance: 0};
		sports.set(a.type, {
			hours: sport.hours + hours,
			sessions: sport.sessions + 1,
			distance: sport.distance + a.distance,
		});

		if (date.getUTCHours() < 9) habits.early++;
		if (date.getUTCHours() >= 18) habits.late++;
		if (date.getUTCDay() % 6 === 0) habits.weekend += a.timerTime;

		const day = dayStart(a.start);
		daily.set(day, (daily.get(day) ?? 0) + a.timerTime / 60);

		const monday = day - ((date.getUTCDay() + 6) % 7) * DAY;
		weeks.set(monday, (weeks.get(monday) ?? 0) + hours);
	}

	const calendar = Array.from({length: 12}, (_, m) => {
		const daysInMonth = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
		return Array.from({length: 31}, (_, i) => {
			if (i >= daysInMonth) return -1;
			const minutes = daily.get(Date.UTC(year, m, i + 1)) ?? 0;
			return minutes === 0 ? 0 : minutes < 45 ? 1 : minutes < 90 ? 2 : minutes < 150 ? 3 : 4;
		});
	});

	const days = [...daily.keys()].sort((a, b) => a - b);
	let streak = {days: 0, from: days[0], to: days[0]};
	let from = days[0];
	for (let i = 0; i < days.length; i++) {
		if (i > 0 && days[i] - days[i - 1] !== DAY) from = days[i];
		const length = (days[i] - from) / DAY + 1;
		if (length > streak.days) streak = {days: length, from, to: days[i]};
	}

	const busiest = maxBy([...weeks], ([, hours]) => hours)!;

	const runs = activities.filter((a) => a.type === 'run' && a.distance > 0);
	const rides = activities.filter((a) => a.type === 'ride' && a.distance > 0);
	const longestRun = maxBy(runs, (a) => a.distance);
	const longestRide = maxBy(rides, (a) => a.distance);
	const fastest = maxBy(
		runs.filter((a) => a.distance >= 10000),
		(a) => -a.timerTime / a.distance,
	);
	const climb = maxBy(activities, (a) => a.ascent);
	const bests: PersonalBest[] = [];
	if (longestRun) bests.push({kind: 'longestRun', value: longestRun.distance, start: longestRun.start});
	if (longestRide) bests.push({kind: 'longestRide', value: longestRide.distance, start: longestRide.start});
	if (fastest) bests.push({kind: 'fastestRun', value: fastest.timerTime / fastest.distance, start: fastest.start});
	if (climb && climb.ascent > 0) bests.push({kind: 'mostClimb', value: climb.ascent, start: climb.start});

	const effort = maxBy(activities, (a) => a.timerTime)!;
	const routed = effort.route
		? effort
		: maxBy(
				activities.filter((a) => a.route),
				(a) => a.timerTime,
			);

	const lastDay = days[days.length - 1];

	return {
		year,
		...totals,
		count: activities.length,
		months,
		bestMonth: months.reduce((best, m, i) => (m.hours > months[best].hours ? i : best), 0),
		split: [...sports]
			.map(([sport, s]) => ({sport, ...s, share: s.hours / (totals.timerTime / 3600)}))
			.sort((a, b) => b.hours - a.hours),
		habits: {
			early: habits.early / activities.length,
			late: habits.late / activities.length,
			weekend: totals.timerTime ? habits.weekend / totals.timerTime : 0,
		},
		calendar,
		activeDays: days.length,
		daysElapsed: (lastDay - Date.UTC(year, 0, 1)) / DAY + 1,
		streak,
		busiestWeek: {from: busiest[0], hours: busiest[1]},
		bests,
		effort: highlight(effort),
		routeActivity: routed?.route ? {...highlight(routed), points: routed.route} : null,
		routes: activities.flatMap((a) => (a.route ? [thin(a.route, 150)] : [])),
		...heartZones(activities, maxHrOverride),
	};
};
