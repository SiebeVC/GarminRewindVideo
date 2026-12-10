/** What the viewer tells us about themselves. All of it is optional and stays on the device. */
export type Personal = {
	name: string;
	/** URL of a square image */
	photo: string | null;
	goals: {
		/** metres */
		run: number | null;
		/** metres */
		ride: number | null;
		activeDays: number | null;
	};
	/** the goal for next year, in the viewer's own words */
	nextGoal: string;
};

export const NOBODY: Personal = {name: '', photo: null, goals: {run: null, ride: null, activeDays: null}, nextGoal: ''};

export const hasGoals = ({goals, nextGoal}: Personal) =>
	Boolean(goals.run || goals.ride || goals.activeDays || nextGoal.trim());

export const possessive = (name: string) => (/s$/i.test(name) ? `${name}’` : `${name}’s`);
