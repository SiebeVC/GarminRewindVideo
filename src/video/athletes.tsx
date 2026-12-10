// Animated silhouettes, drawn as SVG from nothing but the time, so every frame is deterministic.
import React from 'react';
import type {Sport} from '../core/types';

export type Kind = Sport;

type Point = [number, number];

const TAU = Math.PI * 2;

/** A point at `length` from `p`; 0° points down, positive angles swing forward. */
const limb = ([x, y]: Point, degrees: number, length: number): Point => [
	x + Math.sin((degrees * Math.PI) / 180) * length,
	y + Math.cos((degrees * Math.PI) / 180) * length,
];

/** The joint between two bones that reach from `a` to `b`. `bend` picks the side. */
const joint = (a: Point, b: Point, first: number, second: number, bend: 1 | -1): Point => {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const d = Math.min(Math.hypot(dx, dy), first + second - 0.01);
	const along = (first * first - second * second + d * d) / (2 * d);
	const across = Math.sqrt(Math.max(0, first * first - along * along)) * bend;
	const [ux, uy] = [dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy)];
	return [a[0] + ux * along + uy * across, a[1] + uy * along - ux * across];
};

const line = (...points: Point[]) => 'M' + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');

const Bone: React.FC<{points: Point[]; width: number}> = ({points, width}) => (
	<path d={line(...points)} fill="none" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);

const Head: React.FC<{at: Point}> = ({at}) => <circle cx={at[0]} cy={at[1]} r={14} stroke="none" />;

const runner = (phase: number) => {
	const bounce = 6 * Math.abs(Math.sin(TAU * phase));
	const hip: Point = [96, 108 - bounce];
	const shoulder: Point = [hip[0] + 16, hip[1] - 46];
	return (
		<>
			{[0, 0.5].map((offset) => {
				const a = TAU * (phase + offset);
				const thigh = 42 * Math.sin(a) + 6;
				const knee = limb(hip, thigh, 40);
				const foot = limb(knee, thigh - 18 - 95 * Math.max(0, Math.cos(a)), 40);
				const elbow = limb(shoulder, -48 * Math.sin(a), 27);
				const hand = limb(elbow, -48 * Math.sin(a) + 85, 25);
				return (
					<React.Fragment key={offset}>
						<Bone points={[hip, knee, foot]} width={15} />
						<Bone points={[shoulder, elbow, hand]} width={11} />
					</React.Fragment>
				);
			})}
			<Bone points={[hip, shoulder]} width={22} />
			<Head at={[shoulder[0] + 7, shoulder[1] - 21]} />
		</>
	);
};

const hiker = (phase: number) => {
	const hip: Point = [96, 111 - 3 * Math.abs(Math.sin(TAU * phase))];
	const shoulder: Point = [hip[0] + 9, hip[1] - 46];
	const hand = limb(limb(shoulder, 20 + 14 * Math.sin(TAU * phase), 27), 70, 22);
	return (
		<>
			{[0, 0.5].map((offset) => {
				const a = TAU * (phase + offset);
				const thigh = 26 * Math.sin(a);
				const knee = limb(hip, thigh, 40);
				const foot = limb(knee, thigh - 4 - 50 * Math.max(0, Math.cos(a)), 40);
				return <Bone key={offset} points={[hip, knee, foot]} width={15} />;
			})}
			{/* backpack and pole */}
			<Bone points={[[shoulder[0] - 19, shoulder[1] + 6], [hip[0] - 17, hip[1] - 12]]} width={24} />
			<Bone points={[hand, [hand[0] + 22 - 18 * Math.sin(TAU * phase), 192]]} width={4} />
			<Bone points={[shoulder, limb(shoulder, 20 + 14 * Math.sin(TAU * phase), 27), hand]} width={11} />
			<Bone points={[hip, shoulder]} width={22} />
			<Head at={[shoulder[0] + 4, shoulder[1] - 21]} />
		</>
	);
};

const rider = (phase: number) => {
	const rear: Point = [52, 150];
	const front: Point = [190, 150];
	const crank: Point = [112, 152];
	const seat: Point = [96, 100];
	const stem: Point = [168, 100];
	const hip: Point = [96, 90];
	const shoulder: Point = [140, 58];
	const hand: Point = [174, 90];
	return (
		<>
			{[rear, front].map(([x, y]) => (
				<g key={x}>
					<circle cx={x} cy={y} r={38} fill="none" strokeWidth={6} />
					{[0, 60, 120].map((spoke) => {
						const a = spoke + phase * 360 * 2;
						return <Bone key={spoke} points={[limb([x, y], a, 36), limb([x, y], a + 180, 36)]} width={2} />;
					})}
				</g>
			))}
			<Bone points={[rear, crank, seat, rear]} width={6} />
			<Bone points={[crank, stem, seat]} width={6} />
			<Bone points={[front, stem, [170, 88], hand]} width={6} />
			{[0, 0.5].map((offset) => {
				const a = TAU * (phase + offset);
				const pedal: Point = [crank[0] + 18 * Math.cos(a), crank[1] + 18 * Math.sin(a)];
				return (
					<React.Fragment key={offset}>
						<Bone points={[crank, pedal]} width={4} />
						<Bone points={[hip, joint(hip, pedal, 44, 44, 1), pedal]} width={13} />
					</React.Fragment>
				);
			})}
			<Bone points={[hip, shoulder]} width={22} />
			<Bone points={[shoulder, joint(shoulder, hand, 28, 26, 1), hand]} width={11} />
			<Head at={[shoulder[0] + 17, shoulder[1] - 14]} />
		</>
	);
};

const swimmer = (phase: number) => {
	const hip: Point = [78, 122];
	const shoulder: Point = [136, 112];
	const wave = (y: number, shift: number) =>
		line(...Array.from({length: 41}, (_, i): Point => [i * 6, y + 6 * Math.sin(TAU * (i / 10 + shift))]));
	return (
		<>
			{[0, 0.5].map((offset) => {
				const a = TAU * (phase + offset);
				const elbow: Point = [shoulder[0] + 30 * Math.cos(a), shoulder[1] - 30 * Math.sin(a)];
				const hand: Point = [elbow[0] + 28 * Math.cos(a - 0.7), elbow[1] - 28 * Math.sin(a - 0.7)];
				const kick = 11 * Math.sin(TAU * (phase * 3 + offset));
				return (
					<React.Fragment key={offset}>
						<Bone points={[shoulder, elbow, hand]} width={11} />
						<Bone points={[hip, [48, 124 + kick * 0.5], [18, 124 + kick]]} width={13} />
					</React.Fragment>
				);
			})}
			<Bone points={[hip, shoulder]} width={22} />
			<Head at={[160, 104]} />
			<path d={wave(148, -phase)} fill="none" strokeWidth={5} />
			<path d={wave(166, -phase + 0.4)} fill="none" strokeWidth={3} />
		</>
	);
};

const lifter = (phase: number) => {
	const depth = (1 - Math.cos(TAU * phase)) / 2;
	const hip: Point = [92 - 18 * depth, 112 + 34 * depth];
	const shoulder: Point = [hip[0] + 8 + 14 * depth, hip[1] - 46 + 5 * depth];
	const foot: Point = [100, 190];
	const bar: Point = [shoulder[0] - 6, shoulder[1] - 2];
	return (
		<>
			<Bone points={[hip, joint(hip, foot, 40, 40, 1), foot, [114, 190]]} width={16} />
			<Bone points={[hip, shoulder]} width={22} />
			<Bone points={[shoulder, [shoulder[0] + 14, shoulder[1] + 22], bar]} width={11} />
			<Head at={[shoulder[0] + 12, shoulder[1] - 20]} />
			<circle cx={bar[0]} cy={bar[1]} r={26} fill="none" strokeWidth={8} />
			<circle cx={bar[0]} cy={bar[1]} r={6} stroke="none" />
		</>
	);
};

const FIGURES: Record<Kind, {draw: (phase: number) => React.ReactNode; width: number; cadence: number}> = {
	run: {draw: runner, width: 200, cadence: 1.4},
	ride: {draw: rider, width: 240, cadence: 1},
	swim: {draw: swimmer, width: 240, cadence: 0.7},
	hike: {draw: hiker, width: 200, cadence: 0.8},
	other: {draw: lifter, width: 200, cadence: 0.45},
};

export const athleteWidth = (kind: Kind, size: number) => (FIGURES[kind].width / 200) * size;

/** One figure, `size` pixels high. `time` is in seconds. */
export const Athlete: React.FC<{kind: Kind; color: string; size: number; time: number; opacity?: number}> = ({
	kind,
	color,
	size,
	time,
	opacity = 1,
}) => {
	const {draw, width, cadence} = FIGURES[kind];
	return (
		<svg width={athleteWidth(kind, size)} height={size} viewBox={`0 0 ${width} 200`}>
			<g fill={color} stroke={color} opacity={opacity}>
				{draw((time * cadence) % 1)}
			</g>
		</svg>
	);
};

/** A figure crossing the screen from left to right, followed by fading shadows of itself. */
export const Crossing: React.FC<{
	kind: Kind;
	color: string;
	/** top of the figure, in screen pixels */
	top: number;
	size: number;
	time: number;
	/** seconds at which it enters, and how long the crossing takes */
	from?: number;
	duration: number;
	opacity?: number;
}> = ({kind, color, top, size, time, from = 0, duration, opacity = 1}) => {
	const width = athleteWidth(kind, size);
	const x = -width + ((time - from) / duration) * (1080 + width * 2);
	return (
		<>
			{/* the ground the figure moves over */}
			<div
				style={{position: 'absolute', left: 0, top: top + size * 0.96, width: 1080, height: 3, background: color, opacity: 0.2 * opacity}}
			/>
			{[3, 2, 1, 0].map((echo) => (
				<div key={echo} style={{position: 'absolute', top, left: x - echo * width * 0.3}}>
					<Athlete
						kind={kind}
						color={color}
						size={size}
						time={time - echo * 0.07}
						opacity={opacity * (echo ? 0.22 / echo : 1)}
					/>
				</div>
			))}
		</>
	);
};

/** A scrolling heart monitor trace across the screen. */
export const Pulse: React.FC<{color: string; top: number; time: number}> = ({color, top, time}) => {
	const beat: Point[] = [
		[0, 100],
		[70, 100],
		[90, 84],
		[110, 100],
		[130, 100],
		[145, 130],
		[165, 14],
		[185, 160],
		[200, 100],
		[235, 70],
		[270, 100],
	];
	const spacing = 330;
	const shift = (time * 260) % spacing;
	const points = Array.from({length: 5}, (_, i) =>
		beat.map(([x, y]): Point => [x + (i - 1) * spacing + shift, y]),
	).flat();

	return (
		<svg width={1080} height={180} viewBox="0 0 1080 180" style={{position: 'absolute', left: 0, top}}>
			<path d={line(...points)} fill="none" stroke={color} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
		</svg>
	);
};
