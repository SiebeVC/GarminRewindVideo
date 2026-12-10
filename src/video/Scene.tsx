import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Units} from '../core/format';
import type {YearStats} from '../core/types';
import {enter, leave} from './motion';
import {MONO} from './theme';
import type {Personal} from './personal';
import {PACE} from './timing';

export type SceneProps = {stats: YearStats; units: Units; accent: string; title: string; personal: Personal};

/** `t` drives the entrances and is slowed down; `time` is real seconds, for things that keep moving. */
type Clock = {t: number; time: number};

/** Gives a scene its own clock, and the shared entrance and exit. */
export const Scene: React.FC<{
	color: string;
	center?: boolean;
	children: (clock: Clock) => React.ReactNode;
}> = ({color, center, children}) => {
	const frame = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const time = frame / fps;
	const t = time / PACE;
	const into = enter(t, 0, 0.7);
	const out = leave(time, durationInFrames / fps);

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
			{children({t, time})}
		</AbsoluteFill>
	);
};

export const Label: React.FC<{children: React.ReactNode; color: string}> = ({children, color}) => (
	<div style={{font: `500 26px ${MONO}`, letterSpacing: '0.14em', textTransform: 'uppercase', color}}>
		{children}
	</div>
);
