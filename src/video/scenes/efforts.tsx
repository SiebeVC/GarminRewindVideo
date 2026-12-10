import React from 'react';
import {
	distanceUnit,
	formatDate,
	formatDuration,
	formatNumber,
	formatPace,
	heightLabel,
	heightUnit,
	type Units,
} from '../../core/format';
import type {PersonalBest} from '../../core/types';
import {Crossing, Pulse} from '../athletes';
import {draw, enter, pop, rise} from '../motion';
import {Label, Scene, type SceneProps} from '../Scene';
import {BRIGHT, DARK, INK, LINE, mix, MONO, MUTE, SPORT_LABEL} from '../theme';

const headline = {fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em'} as const;

export const Effort: React.FC<SceneProps & {hasMap: boolean}> = ({stats, units, accent, hasMap}) => (
	<Scene color={INK}>
		{({t}) => {
			const {effort} = stats;
			const cells = [
				['Distance', formatNumber(effort.distance / distanceUnit(units), 1), units],
				['Climb', formatNumber(effort.ascent / heightUnit(units)), heightLabel(units)],
				['Avg HR', effort.avgHr ? formatNumber(effort.avgHr) : '—', 'bpm'],
			];
			return (
				<>
					<Label color={accent}>Your biggest day out</Label>
					<div style={{...rise(enter(t, 0.2)), font: `500 34px ${MONO}`, color: BRIGHT}}>
						{SPORT_LABEL[effort.type]} · {formatDate(effort.start)}
					</div>
					<div style={{fontSize: 210, fontWeight: 800, lineHeight: 0.9, letterSpacing: '-0.05em', color: accent}}>
						{formatDuration(effort.timerTime * draw(t, 0.3, 1.6))}
					</div>
					<div style={{display: 'flex', gap: 24, marginTop: 20}}>
						{cells.map(([label, value, unit], i) => (
							<div
								key={label}
								style={{
									...rise(enter(t, 0.9 + i * 0.15)),
									flex: 1,
									display: 'flex',
									flexDirection: 'column',
									gap: 6,
									borderTop: `2px solid ${LINE}`,
									paddingTop: 20,
								}}
							>
								<span style={{font: `500 22px ${MONO}`, letterSpacing: '0.1em', textTransform: 'uppercase', color: MUTE}}>
									{label}
								</span>
								<span style={{fontSize: 68, fontWeight: 700, letterSpacing: '-0.02em'}}>
									{value}
									<span style={{fontSize: 34, fontWeight: 500, marginLeft: 8}}>{unit}</span>
								</span>
							</div>
						))}
					</div>
					{!hasMap && (
						<div
							style={{
								marginTop: 40,
								height: 420,
								borderRadius: 16,
								border: `2px dashed ${LINE}`,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								font: `500 24px ${MONO}`,
								color: MUTE,
							}}
						>
							no GPS track for this activity
						</div>
					)}
				</>
			);
		}}
	</Scene>
);

const ZONE_NAMES = ['Easy', 'Endurance', 'Tempo', 'Threshold', 'Max'];

export const Heart: React.FC<SceneProps> = ({stats, accent}) => (
	<Scene color={INK}>
		{({t, time}) => {
			const colors = ['#7FA8C9', '#6FC3A0', accent, '#FFB547', '#FF5F4A'];
			const total = stats.zones.reduce((a, b) => a + b, 0);
			const max = Math.max(...stats.zones) || 1;
			if (total === 0) {
				return (
					<>
						<Label color={accent}>Heart rate zones</Label>
						<div style={{...headline, fontSize: 76}}>No heart-rate data found.</div>
					</>
				);
			}

			return (
				<>
					<Pulse color="#FF5F4A" top={1670} time={time} />
					<Label color={accent}>Heart rate zones{stats.zonesEstimated ? ' · partly estimated' : ''}</Label>
					<div style={{...headline, fontSize: 96}}>
						<span style={{color: '#FF5F4A'}}>
							{formatNumber((stats.zones[3] + stats.zones[4]) * draw(t, 0.4, 2))} hours
						</span>{' '}
						at threshold or above.
					</div>
					<div style={{display: 'flex', flexDirection: 'column-reverse', gap: 44, marginTop: 70}}>
						{stats.zones.map((hours, i) => {
							const p = draw(t, 0.5 + i * 0.14, 1.1);
							return (
								<div key={i} style={{display: 'flex', flexDirection: 'column', gap: 12}}>
									<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
										<span style={{fontSize: 44, fontWeight: 600}}>
											<span style={{font: `500 30px ${MONO}`, color: colors[i], marginRight: 16}}>Z{i + 1}</span>
											{ZONE_NAMES[i]}
										</span>
										<span style={{font: `500 30px ${MONO}`, color: BRIGHT, opacity: p}}>
											{formatNumber(hours)} h · {Math.round((hours / total) * 100)}%
										</span>
									</div>
									<div style={{height: 110, background: mix(DARK, INK, 0.07), borderRadius: 8}}>
										<div
											style={{
												height: '100%',
												width: `${(hours / max) * 100 * p}%`,
												background: colors[i],
												borderRadius: 8,
											}}
										/>
									</div>
								</div>
							);
						})}
					</div>
				</>
			);
		}}
	</Scene>
);

const describe = (best: PersonalBest, units: Units) => {
	const dist = distanceUnit(units);
	switch (best.kind) {
		case 'longestRun':
			return {label: 'Longest run', value: formatNumber(best.value / dist, 1), unit: units};
		case 'longestRide':
			return {label: 'Longest ride', value: formatNumber(best.value / dist), unit: units};
		case 'fastestRun':
			return {label: 'Fastest 10K+ pace', value: formatPace(best.value * dist), unit: `/${units}`};
		case 'mostClimb':
			return {label: 'Most climbing', value: formatNumber(best.value / heightUnit(units)), unit: heightLabel(units)};
	}
};

export const Records: React.FC<SceneProps> = ({stats, units, accent}) => (
	<Scene color={INK}>
		{({t, time}) => (
			<>
				<Crossing kind="swim" color="#4FD1E8" top={1650} size={230} time={time} from={0.5} duration={6} />
				<Label color={accent}>Personal bests</Label>
				<div style={{...headline, fontSize: 110, letterSpacing: '-0.04em'}}>New year, new numbers.</div>
				<div style={{display: 'flex', flexDirection: 'column', gap: 28, marginTop: 50}}>
					{stats.bests.map((best, i) => {
						const p = pop(t, 0.6 + i * 0.35);
						const {label, value, unit} = describe(best, units);
						return (
							<div
								key={best.kind}
								style={{
									opacity: Math.min(1, Math.max(0, p * 1.5)),
									translate: `${(1 - p) * 220}px 0px`,
									background: mix(DARK, INK, 0.06),
									borderRadius: 20,
									padding: 44,
									display: 'flex',
									justifyContent: 'space-between',
									alignItems: 'flex-end',
									gap: 20,
								}}
							>
								<div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
									<span
										style={{font: `500 24px ${MONO}`, letterSpacing: '0.1em', textTransform: 'uppercase', color: accent}}
									>
										{label}
									</span>
									<span style={{fontSize: 110, fontWeight: 800, lineHeight: 0.9, letterSpacing: '-0.04em'}}>
										{value}
										<span style={{fontSize: 44, fontWeight: 600, marginLeft: 10}}>{unit}</span>
									</span>
								</div>
								<span style={{font: `500 26px ${MONO}`, color: MUTE}}>{formatDate(best.start)}</span>
							</div>
						);
					})}
				</div>
			</>
		)}
	</Scene>
);
