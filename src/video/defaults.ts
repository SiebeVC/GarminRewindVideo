import {staticFile} from 'remotion';
import {sampleActivities} from '../core/sample';
import {computeStats} from '../core/stats';
import type {RewindProps} from './Rewind';
import {NOBODY} from './personal';
import {ACCENTS} from './theme';

export const BUILT_IN_MUSIC = staticFile('soundtrack.mp3');
/** the same track with room for the "Goals" scene */
export const BUILT_IN_MUSIC_WITH_GOALS = staticFile('soundtrack-goals.mp3');

export const defaultProps: RewindProps = {
	stats: computeStats(sampleActivities(), 2026)!,
	title: 'Garmin Rewind',
	units: 'km',
	accent: ACCENTS[0],
	hideRouteEnds: true,
	musicSrc: BUILT_IN_MUSIC,
	personal: NOBODY,
	format: 'vertical',
	demo: true,
};
