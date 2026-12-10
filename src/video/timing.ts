export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

/** Seconds. Approximated from the timeline of the design. */
export const SCENES = [
	{name: 'Intro', start: 0, duration: 4.5},
	{name: 'Distance', start: 4.5, duration: 4.5},
	{name: 'Climb', start: 9, duration: 4.5},
	{name: 'Months', start: 13.5, duration: 5},
	{name: 'Split', start: 18.5, duration: 4.5},
	{name: 'Calendar', start: 23, duration: 5},
	{name: 'Effort', start: 28, duration: 4.5},
	{name: 'Route', start: 32.5, duration: 5},
	{name: 'Heart', start: 37.5, duration: 4.5},
	{name: 'Records', start: 42, duration: 5},
	{name: 'Streak', start: 47, duration: 4.5},
	{name: 'Outro', start: 51.5, duration: 5},
] as const;

export type SceneName = (typeof SCENES)[number]['name'];

export const DURATION_IN_FRAMES = Math.round(
	(SCENES[SCENES.length - 1].start + SCENES[SCENES.length - 1].duration) * FPS,
);
