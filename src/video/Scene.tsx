import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Units} from '../core/format';
import type {YearStats} from '../core/types';
import {enter, leave} from './motion';
import {MONO} from './theme';

export type SceneProps = {stats: YearStats; units: Units; accent: string; title: string};

type Clock = {t: number; duration: number};

/** Gives a scene its own time in seconds, and the shared entrance and exit. */
export const Scene: React.FC<{
	color: string;
	center?: boolean;
	children: (clock: Clock) => React.ReactNode;
}> = ({color, center, children}) => {
	const frame = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const t = frame / fps;
	const duration = durationInFrames / fps;
	const into = enter(t, 0, 0.7);
	const out = leave(t, duration);

	return (
		<AbsoluteFill
			style={{
				boxSizing: 'border-box',
				padding: center ? '0 84px' : '230px 84px 0',
				justifyContent: center ? 'center' : 'flex-start',
				gap: 28,
				color,
				opacity: into * (1 - out),
				translate: `0px ${(1 - into) * 70 - out * 70}px`,
			}}
		>
			{children({t, duration})}
		</AbsoluteFill>
	);
};

export const Label: React.FC<{children: React.ReactNode; color: string}> = ({children, color}) => (
	<div style={{font: `500 26px ${MONO}`, letterSpacing: '0.14em', textTransform: 'uppercase', color}}>
		{children}
	</div>
);
