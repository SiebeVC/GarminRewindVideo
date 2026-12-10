import {Easing, interpolate} from 'remotion';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** All times in seconds. */
export const progress = (t: number, from: number, to: number) => interpolate(t, [from, to], [0, 1], clamp);

export const enter = (t: number, start: number, duration = 0.6) =>
	Easing.out(Easing.cubic)(progress(t, start, start + duration));

export const draw = (t: number, start: number, duration = 1.2) =>
	Easing.inOut(Easing.cubic)(progress(t, start, start + duration));

export const pop = (t: number, start: number, duration = 0.55) => {
	const value = Easing.out(Easing.back(1.70158))(progress(t, start, start + duration));
	// the easing gives 2e-16 instead of 0 before it starts; the exporter cannot draw something that small
	return Math.abs(value) < 0.001 ? 0 : value;
};

export const leave = (t: number, end: number) => Easing.in(Easing.cubic)(progress(t, end - 0.35, end));

export const rise = (p: number, distance = 50) => ({
	opacity: Math.min(1, Math.max(0, p)),
	translate: `0px ${(1 - p) * distance}px`,
});
