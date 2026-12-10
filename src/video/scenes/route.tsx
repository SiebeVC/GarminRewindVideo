import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {distanceUnit, formatDate, formatDuration, formatNumber} from '../../core/format';
import {draw, enter, leave, progress, rise} from '../motion';
import {partialRoute, toPath, type Projected} from '../route';
import {Label, Scene, type SceneProps} from '../Scene';
import {DARK, INK, mix, MONO, MUTE} from '../theme';
import {PACE, SCENES, type SceneName} from '../timing';

const scene = (name: SceneName) => SCENES.find((s) => s.name === name)!;
const headline = {fontSize: 76, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em'} as const;

/** Position of the moving dot, with t in seconds since the start of "Route". */
const dotProgress = (t: number) => draw(t, 1.3, scene('Route').duration - 2.2);

export const RouteStats: React.FC<SceneProps & {trimmed: boolean; hasMap: boolean}> = ({
	stats,
	units,
	accent,
	trimmed,
	hasMap,
}) => (
	<Scene color={INK}>
		{({t, time}) => {
			const activity = stats.routeActivity;
			if (!activity || !hasMap) {
				return (
					<>
						<Label color={accent}>The route</Label>
						<div style={headline}>No GPS data found.</div>
					</>
				);
			}

			const dist = activity.distance / distanceUnit(units);
			const p = dotProgress(time);
			return (
				<>
					<Label color={accent}>The route · {formatDate(activity.start)}</Label>
					<div style={headline}>
						{formatNumber(dist)} {units}. {trimmed ? 'What a day out.' : 'Every metre of it.'}
					</div>
					<div
						style={{
							position: 'absolute',
							left: 84,
							right: 84,
							top: 1590,
							display: 'flex',
							justifyContent: 'space-between',
							font: `500 44px ${MONO}`,
							...rise(enter(t, 0.9)),
						}}
					>
						<span>
							<span style={{color: MUTE}}>{units.toUpperCase()} </span>
							{formatNumber(dist * p, 1)}
						</span>
						<span>
							<span style={{color: MUTE}}>TIME </span>
							{formatDuration(activity.timerTime * p)}
						</span>
					</div>
				</>
			);
		}}
	</Scene>
);

/**
 * The map lives across two scenes: it appears under "Effort" and grows into
 * "Route". It only appears under "Effort" when it belongs to that activity.
 */
export const RouteMap: React.FC<{route: Projected; accent: string; withEffort: boolean}> = ({
	route,
	accent,
	withEffort,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const effort = scene('Effort');
	const own = scene('Route');
	const end = own.start + own.duration;
	if (t < (withEffort ? effort.start : own.start) || t >= end) return null;

	const into = enter(t, withEffort ? effort.start + 1.2 * PACE : own.start, 0.7 * PACE);
	const grow = withEffort ? draw(t, own.start - 0.1, PACE) : 1;
	const rect = {left: 84, top: 1170 - grow * 730, width: 912, height: 520 + grow * 560};
	const drawn = withEffort ? draw(t, effort.start + 1.4 * PACE, 2.2 * PACE) : draw(t, own.start + 0.2, 1.5 * PACE);
	const dot = partialRoute(route, dotProgress(t - own.start)).at(-1)!;
	// stroke widths are meant in screen pixels
	const px = 1000 / Math.min(rect.width, rect.height);

	return (
		<AbsoluteFill>
			<div
				style={{
					position: 'absolute',
					...rect,
					borderRadius: 20,
					overflow: 'hidden',
					background: mix(DARK, INK, 0.05),
					opacity: into * (1 - leave(t, end)),
				}}
			>
				<svg
					viewBox="0 0 1000 1000"
					width={rect.width}
					height={rect.height}
					style={{scale: String(1 + 0.05 * progress(t, own.start, end))}}
				>
					<path
						d={toPath(route.points)}
						fill="none"
						stroke={mix(DARK, INK, 0.18)}
						strokeWidth={14 * px}
						strokeLinejoin="round"
						strokeLinecap="round"
					/>
					{drawn > 0 && (
						<>
							<path
								d={toPath(partialRoute(route, drawn))}
								fill="none"
								stroke={accent}
								strokeWidth={7 * px}
								strokeLinejoin="round"
								strokeLinecap="round"
							/>
							<circle cx={route.points[0][0]} cy={route.points[0][1]} r={12} fill={INK} />
						</>
					)}
					{t >= own.start + 1.2 && (
						<>
							<circle cx={dot[0]} cy={dot[1]} r={26} fill={accent} opacity={0.3} />
							<circle cx={dot[0]} cy={dot[1]} r={13} fill={INK} stroke={DARK} strokeWidth={4} />
						</>
					)}
				</svg>
			</div>
		</AbsoluteFill>
	);
};
