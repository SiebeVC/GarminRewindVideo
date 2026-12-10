import {staticFile} from 'remotion';
import {sampleActivities} from '../core/sample';
import {computeStats} from '../core/stats';
import type {RewindProps} from './Rewind';
import {ACCENTS} from './theme';

export const BUILT_IN_MUSIC = staticFile('soundtrack.mp3');

export const defaultProps: RewindProps = {
	stats: computeStats(sampleActivities(), 2026)!,
	title: 'Garmin Rewind',
	units: 'km',
	accent: ACCENTS[0],
	hideRouteEnds: true,
	musicSrc: BUILT_IN_MUSIC,
};
