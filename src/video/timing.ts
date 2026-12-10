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

/** Something that pops or fades in is seen shortly after its start. Takes the pop() or enter() call. */
const shown = (start: number, duration = 0.6) => start + 0.25 * duration;

const series = (count: number, time: (i: number) => number) => Array.from({length: count}, (_, i) => time(i));

/**
 * The lists that appear one item at a time, for the soundtrack to blip along. Times are in the
 * scene's slowed clock (see PACE). The arguments mirror the animations in scenes/, so change them together.
 */
const LISTS: Partial<Record<SceneName, number[]>> = {
	Intro: series(4, (i) => shown(0.35 + i * 0.12, 0.55)),
	Split: series(5, (i) => shown(1.1 + i * 0.16)),
	Records: series(4, (i) => shown(0.6 + i * 0.35, 0.55)),
	Outro: series(6, (i) => shown(0.4 + i * 0.12)),
};

export type Cue = {at: number; scene: SceneName};

/** When list items appear, in seconds from the start of the video. */
export const cuesFor = (withGoals: boolean): Cue[] =>
	scenesFor(withGoals).flatMap(({name, start}) => (LISTS[name] ?? []).map((t) => ({at: start + t * PACE, scene: name})));
