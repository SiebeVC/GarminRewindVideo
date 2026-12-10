export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

/** How much slower the animations inside a scene run than in the design. */
export const PACE = 1.3;

/** Seconds. Scene starts fall on the beats of the soundtrack (scripts/make-soundtrack.mjs). */
export const SCENES = [
	{name: 'Intro', start: 0, duration: 6},
	{name: 'Distance', start: 6, duration: 6},
	{name: 'Climb', start: 12, duration: 6},
	{name: 'Months', start: 18, duration: 6.5},
	{name: 'Split', start: 24.5, duration: 6},
	{name: 'Calendar', start: 30.5, duration: 6.5},
	{name: 'Effort', start: 37, duration: 6},
	{name: 'Route', start: 43, duration: 6.5},
	{name: 'Heart', start: 49.5, duration: 6},
	{name: 'Records', start: 55.5, duration: 6.5},
	{name: 'Streak', start: 62, duration: 6},
	{name: 'Outro', start: 68, duration: 6.5},
] as const;

export type SceneName = (typeof SCENES)[number]['name'];

export const DURATION_IN_FRAMES = Math.round(
	(SCENES[SCENES.length - 1].start + SCENES[SCENES.length - 1].duration) * FPS,
);
