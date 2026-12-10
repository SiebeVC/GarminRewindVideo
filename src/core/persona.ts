import type {Sport, YearStats} from './types';

export type Persona = {title: string; reason: string};

const NOUN: Record<Sport, string> = {run: 'Runner', ride: 'Cyclist', swim: 'Swimmer', hike: 'Hiker', other: 'Athlete'};

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** The title that fits the year best: the trait furthest above its threshold wins. */
export const persona = (stats: YearStats): Persona => {
	const {habits, split} = stats;
	const consistency = stats.activeDays / stats.daysElapsed;
	const climbPerKm = stats.distance > 0 ? stats.ascent / (stats.distance / 1000) : 0;
	const top = split[0];
	const varied = split.filter((s) => s.share >= 0.15).length;

	const traits = [
		{score: habits.early / 0.4, title: 'Early Bird', reason: `${percent(habits.early)} of your sessions started before 9:00.`},
		{score: habits.late / 0.4, title: 'Night Owl', reason: `${percent(habits.late)} of your sessions started after 18:00.`},
		{score: habits.weekend / 0.5, title: 'Weekend Warrior', reason: `${percent(habits.weekend)} of your hours fell on a weekend.`},
		{score: consistency / 0.7, title: 'Streak Keeper', reason: `You moved on ${percent(consistency)} of all days.`},
		{score: climbPerKm / 15, title: 'Mountain Goat', reason: `You climbed ${Math.round(climbPerKm)} m for every kilometre.`},
		{score: varied / 3, title: 'All-Rounder', reason: `${varied} sports each got a serious share of your time.`},
		{score: top.share / 0.7, title: `Pure ${NOUN[top.sport]}`, reason: `One sport took ${percent(top.share)} of your time.`},
	];

	const best = traits.reduce((a, b) => (b.score > a.score ? b : a));
	return best.score >= 1
		? {title: best.title, reason: best.reason}
		: {title: 'Steady Mover', reason: `${stats.count} activities, spread nicely through the year.`};
};
