import {Audio} from '@remotion/media';
import React, {useMemo} from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Units} from '../core/format';
import type {YearStats} from '../core/types';
import {buildAtlas} from './atlas';
import {useFonts} from './fonts';
import {enter, progress} from './motion';
import {hasGoals, possessive, type Personal} from './personal';
import {projectRoute, trimRoute} from './route';
import type {SceneProps} from './Scene';
import {AllRoutes} from './scenes/atlas';
import {Effort, Heart, Records} from './scenes/efforts';
import {Calendar, Months, Split, Streak} from './scenes/rhythm';
import {RouteMap, RouteStats} from './scenes/route';
import {Goals, PersonaScene} from './scenes/personal';
import {Climb, Distance, Intro, Outro} from './scenes/totals';
import {SidePanel} from './SidePanel';
import {DARK, INK, mix, MONO, readableAccent, SANS, SITE} from './theme';
import {HEIGHT, scenesFor, WIDTH, type SceneName, type SceneTime} from './timing';

export type RewindProps = {
	stats: YearStats;
	/** without the year */
	title: string;
	units: Units;
	accent: string;
	hideRouteEnds: boolean;
	/** URL of an audio file; null for a silent video */
	musicSrc: string | null;
	personal: Personal;
	format: 'vertical' | 'square';
	/** the made-up sample year: say so on screen, so a shared video cannot pass for real */
	demo: boolean;
};

const ACCENT_BACKGROUND: SceneName[] = ['Distance', 'Streak'];
const ROUTE_TRIM_METRES = 500;
const MUSIC_FADE_SECONDS = 2;

/** A see-through "Demo data" across the whole picture, corner to corner. */
const Watermark: React.FC = () => {
	const {width, height} = useVideoConfig();

	return (
		<AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', overflow: 'hidden'}}>
			<div
				style={{
					rotate: `${-(Math.atan2(height, width) * 180) / Math.PI}deg`,
					whiteSpace: 'nowrap',
					fontFamily: SANS,
					fontSize: Math.hypot(width, height) * 0.12,
					fontWeight: 800,
					letterSpacing: '0.04em',
					textTransform: 'uppercase',
					// mid grey shows on the dark scenes and on the coloured ones
					color: '#808080',
					opacity: 0.35,
				}}
			>
				Demo data
			</div>
		</AbsoluteFill>
	);
};

/** Story-style progress bars and header, cross-fading between scene colours. */
const Chrome: React.FC<{title: string; accent: string; scenes: SceneTime[]; children: React.ReactNode}> = ({
	title,
	accent,
	scenes,
	children,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const found = scenes.findIndex((s) => t >= s.start && t < s.start + s.duration);
	const index = found === -1 ? scenes.length - 1 : found;
	const current = scenes[index];
	const previous = scenes[index - 1] ?? current;
	const colored = (name: SceneName) => ACCENT_BACKGROUND.includes(name);
	const blend = enter(t, current.start, 0.5);
	const background = mix(colored(previous.name) ? accent : DARK, colored(current.name) ? accent : DARK, blend);
	const ink = mix(colored(previous.name) ? DARK : INK, colored(current.name) ? DARK : INK, blend);

	return (
		<AbsoluteFill style={{background, fontFamily: SANS, overflow: 'hidden'}}>
			<div style={{position: 'absolute', left: 48, right: 48, top: 56, display: 'flex', gap: 8}}>
				{scenes.map((s) => (
					<div
						key={s.name}
						style={{flex: 1, height: 6, borderRadius: 3, background: mix(background, ink, 0.25), overflow: 'hidden'}}
					>
						<div
							style={{height: '100%', width: `${progress(t, s.start, s.start + s.duration) * 100}%`, background: ink}}
						/>
					</div>
				))}
			</div>
			<div
				style={{
					position: 'absolute',
					left: 48,
					right: 48,
					top: 88,
					display: 'flex',
					justifyContent: 'space-between',
					font: `500 24px ${MONO}`,
					letterSpacing: '0.12em',
					textTransform: 'uppercase',
					color: ink,
				}}
			>
				<span>{title}</span>
				<span>
					{String(index + 1).padStart(2, '0')} / {scenes.length}
				</span>
			</div>
			{children}
			<div
				style={{
					position: 'absolute',
					left: 0,
					right: 0,
					bottom: 14,
					display: 'flex',
					justifyContent: 'center',
					font: `500 26px ${MONO}`,
					letterSpacing: '0.06em',
					color: ink,
					opacity: 0.75,
				}}
			>
				{`Make yours at ${SITE}`}
			</div>
		</AbsoluteFill>
	);
};

export const Rewind: React.FC<RewindProps> = ({
	stats,
	title,
	units,
	hideRouteEnds,
	musicSrc,
	personal,
	format,
	demo,
	...chosen
}) => {
	useFonts();
	const accent = readableAccent(chosen.accent);
	const {fps, durationInFrames} = useVideoConfig();

	const route = useMemo(() => {
		if (!stats.routeActivity) return null;
		const {points} = stats.routeActivity;
		const track = hideRouteEnds ? trimRoute(points, ROUTE_TRIM_METRES) : points;
		return track.length > 1 ? projectRoute(track) : null;
	}, [stats, hideRouteEnds]);

	const atlas = useMemo(() => buildAtlas(stats.routes, hideRouteEnds), [stats, hideRouteEnds]);

	const mapUnderEffort = route !== null && stats.routeActivity?.start === stats.effort.start;
	const props: SceneProps = {stats, units, accent, title, personal};
	const timeline = scenesFor(hasGoals(personal));

	const scenes: Record<SceneName, React.ReactNode> = {
		Intro: <Intro {...props} />,
		Distance: <Distance {...props} />,
		Climb: <Climb {...props} />,
		Months: <Months {...props} />,
		Split: <Split {...props} />,
		Calendar: <Calendar {...props} />,
		Effort: <Effort {...props} hasMap={mapUnderEffort} />,
		Route: <RouteStats {...props} hasMap={route !== null} trimmed={hideRouteEnds} />,
		Atlas: <AllRoutes {...props} atlas={atlas} />,
		Heart: <Heart {...props} />,
		Records: <Records {...props} />,
		Streak: <Streak {...props} />,
		Goals: <Goals {...props} />,
		Persona: <PersonaScene {...props} />,
		Outro: <Outro {...props} />,
	};

	const story = (
		<Chrome title={`${personal.name ? possessive(personal.name) : title} ${stats.year}`} accent={accent} scenes={timeline}>
			{timeline.map((s) => (
				<Sequence
					key={s.name}
					name={s.name}
					from={Math.round(s.start * fps)}
					durationInFrames={Math.round(s.duration * fps)}
				>
					{scenes[s.name]}
				</Sequence>
			))}
			{route && <RouteMap route={route} accent={accent} withEffort={mapUnderEffort} />}
		</Chrome>
	);

	// square: the story at full height on the left, the personal column beside it
	const scale = 1080 / HEIGHT;

	return (
		<AbsoluteFill>
			{format === 'square' ? (
				<>
					<div style={{position: 'absolute', left: 0, top: 0, width: WIDTH, height: HEIGHT, scale: String(scale), transformOrigin: 'top left'}}>
						{story}
					</div>
					<SidePanel left={WIDTH * scale} stats={stats} units={units} accent={accent} title={title} personal={personal} />
				</>
			) : (
				story
			)}
			{demo && <Watermark />}
			{musicSrc && (
				// a shorter track of the visitor's own repeats; a longer one fades out with the video
				<Audio
					src={musicSrc}
					loop
					volume={(f) => Math.max(0, Math.min(1, (durationInFrames - f) / (MUSIC_FADE_SECONDS * fps)))}
				/>
			)}
		</AbsoluteFill>
	);
};
