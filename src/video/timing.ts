// No imports here: scripts/make-soundtrack.mjs loads this file with plain Node.
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

/** How much slower the animations inside a scene run than in the design. */
export const PACE = 1.3;

/** Seconds. Every duration is a multiple of a beat (0.5 s), so scene starts fall on the soundtrack's beats. */
const DURATIONS = [
	['Intro', 6],
	['Distance', 6],
	['Climb', 6],
	['Months', 6.5],
	['Split', 6],
	['Calendar', 6.5],
	['Effort', 6],
	['Route', 6.5],
	['Atlas', 6.5],
	['Heart', 6],
	['Records', 6.5],
	['Streak', 6],
	['Goals', 6],
	['Persona', 6],
	['Outro', 6.5],
] as const;

export type SceneName = (typeof DURATIONS)[number][0];

export type SceneTime = {name: SceneName; start: number; duration: number};

/** The "Goals" scene is only part of the video when the viewer set a goal. */
export const scenesFor = (withGoals: boolean): SceneTime[] => {
	let start = 0;
	return DURATIONS.filter(([name]) => withGoals || name !== 'Goals').map(([name, duration]) => {
		const scene = {name, start, duration};
		start += duration;
		return scene;
	});
};

export const SCENES = scenesFor(false);

export const secondsFor = (withGoals: boolean) => {
	const last = scenesFor(withGoals).at(-1)!;
	return last.start + last.duration;
};

export const framesFor = (withGoals: boolean) => Math.round(secondsFor(withGoals) * FPS);
