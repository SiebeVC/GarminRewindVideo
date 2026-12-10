import React from 'react';
import {Img} from 'remotion';
import {distanceUnit, formatNumber, type Units} from '../core/format';
import {persona} from '../core/persona';
import type {YearStats} from '../core/types';
import type {Personal} from './personal';
import {DARK, INK, mix, MONO, SANS} from './theme';

/** The column beside the story in the square format. */
export const SidePanel: React.FC<{
	left: number;
	stats: YearStats;
	units: Units;
	accent: string;
	title: string;
	personal: Personal;
}> = ({left, stats, units, accent, title, personal}) => {
	const name = personal.name || title;
	const rows = [
		[formatNumber(stats.distance / distanceUnit(units)), units],
		[formatNumber(stats.timerTime / 3600), 'hours'],
		[formatNumber(stats.activeDays), 'active days'],
	];

	return (
		<div
			style={{
				position: 'absolute',
				left,
				top: 0,
				width: 1080 - left,
				height: 1080,
				boxSizing: 'border-box',
				padding: '0 44px',
				display: 'flex',
				flexDirection: 'column',
				justifyContent: 'center',
				gap: 22,
				background: accent,
				color: DARK,
				fontFamily: SANS,
			}}
		>
			{personal.photo && <Img src={personal.photo} style={{width: 190, height: 190, borderRadius: 95}} />}
			<div style={{fontSize: name.length > 11 ? 46 : 68, fontWeight: 800, lineHeight: 1}}>{name}</div>
			<div style={{fontSize: 150, fontWeight: 800, lineHeight: 0.85, letterSpacing: '-0.05em'}}>{stats.year}</div>
			<div style={{font: `500 24px ${MONO}`, letterSpacing: '0.1em', textTransform: 'uppercase'}}>
				{persona(stats).title}
			</div>
			<div style={{height: 3, background: mix(accent, DARK, 0.5)}} />
			{rows.map(([value, label]) => (
				<div key={label} style={{display: 'flex', alignItems: 'baseline', gap: 14}}>
					<span style={{fontSize: 66, fontWeight: 800, color: DARK}}>{value}</span>
					<span style={{font: `500 24px ${MONO}`, color: mix(DARK, INK, 0.12)}}>{label}</span>
				</div>
			))}
		</div>
	);
};
