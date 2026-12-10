export type Sport = 'run' | 'ride' | 'swim' | 'hike' | 'other';

export type LatLng = [number, number];

export type Activity = {
	/** Start as wall-clock time at the activity's location, in ms. Read it with the getUTC* methods. */
	start: number;
	type: Sport;
	/** metres */
	distance: number;
	/** seconds the activity timer ran */
	timerTime: number;
	/** metres */
	ascent: number;
	kcal: number;
	avgHr: number | null;
	maxHr: number | null;
	/** Seconds spent at each heart rate, index = bpm. Absent without HR samples. */
	hrSeconds?: Record<number, number>;
	route?: LatLng[];
};

export type ImportResult = {
	activities: Activity[];
	fitFiles: number;
	/** FIT or ZIP files that could not be read */
	damaged: number;
	duplicates: number;
};

export type PersonalBest = {
	kind: 'longestRun' | 'longestRide' | 'fastestRun' | 'mostClimb';
	/** metres, or seconds per metre for fastestRun */
	value: number;
	start: number;
};

export type Highlight = {
	type: Sport;
	start: number;
	distance: number;
	timerTime: number;
	ascent: number;
	avgHr: number | null;
};

/** Everything the composition needs, in SI units. */
export type YearStats = {
	year: number;
	distance: number;
	timerTime: number;
	ascent: number;
	kcal: number;
	count: number;
	months: {hours: number; bySport: Partial<Record<Sport, number>>}[];
	bestMonth: number;
	split: {sport: Sport; hours: number; sessions: number; share: number; distance: number}[];
	/** shares from 0 to 1: sessions starting before 9:00 or from 18:00, and time spent on weekends */
	habits: {early: number; late: number; weekend: number};
	/** 12 rows of 31 days: -1 = no such day, 0 = rest, 1..4 = intensity */
	calendar: number[][];
	activeDays: number;
	daysElapsed: number;
	streak: {days: number; from: number; to: number};
	busiestWeek: {from: number; hours: number};
	bests: PersonalBest[];
	effort: Highlight;
	/** The activity whose GPS track is drawn. It can differ from `effort`. */
	routeActivity: (Highlight & {points: LatLng[]}) | null;
	/** every GPS track of the year, oldest first, thinned out */
	routes: LatLng[][];
	/** hours in zones 1 to 5 */
	zones: number[];
	zonesEstimated: boolean;
};
