import React from 'react';
import {distanceUnit, formatNumber} from '../../core/format';
import {persona} from '../../core/persona';
import {Athlete, Crossing} from '../athletes';
import {draw, enter, pop, rise} from '../motion';
import {Label, Scene, type SceneProps} from '../Scene';
import {DARK, INK, mix, MONO, MUTE, SOFT} from '../theme';

const headline = {fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em'} as const;

export const Goals: React.FC<SceneProps> = ({stats, units, accent, personal}) => (
	<Scene color={INK}>
		{({t}) => {
			const sport = (name: 'run' | 'ride') => stats.split.find((s) => s.sport === name)?.distance ?? 0;
			const dist = distanceUnit(units);
			const rows = [
				{label: 'Running', done: sport('run') / dist, goal: (personal.goals.run ?? 0) / dist, unit: units},
				{label: 'Cycling', done: sport('ride') / dist, goal: (personal.goals.ride ?? 0) / dist, unit: units},
				{label: 'Active days', done: stats.activeDays, goal: personal.goals.activeDays ?? 0, unit: 'days'},
			].filter((row) => row.goal > 0);
			const reached = rows.filter((row) => row.done >= row.goal).length;
			const next = personal.nextGoal.trim();

			return (
				<>
					<Label color={accent}>{rows.length ? 'Your goals' : 'Looking ahead'}</Label>
					{rows.length > 0 && (
						<div style={{...headline, fontSize: 96}}>
							{reached === rows.length ? 'You hit ' : 'You reached '}
							<span style={{color: accent}}>
								{reached} of {rows.length}
							</span>
							.
						</div>
					)}
					<div style={{display: 'flex', flexDirection: 'column', gap: 54, marginTop: 40}}>
						{rows.map((row, i) => {
							const p = draw(t, 0.5 + i * 0.25, 1.6);
							const share = row.done / row.goal;
							return (
								<div key={row.label} style={{display: 'flex', flexDirection: 'column', gap: 14}}>
									<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
										<span style={{fontSize: 52, fontWeight: 700}}>{row.label}</span>
										<span style={{fontSize: 80, fontWeight: 800, color: share >= 1 ? accent : INK}}>
											{Math.round(share * 100 * p)}%
										</span>
									</div>
									<div style={{height: 60, borderRadius: 30, background: mix(DARK, INK, 0.08)}}>
										<div style={{height: '100%', width: `${Math.min(1, share) * p * 100}%`, borderRadius: 30, background: accent}} />
									</div>
									<span style={{font: `500 28px ${MONO}`, color: SOFT}}>
										{formatNumber(row.done)} of {formatNumber(row.goal)} {row.unit}
									</span>
								</div>
							);
						})}
					</div>
					{next && (
						<div style={{...rise(enter(t, 2.2)), display: 'flex', flexDirection: 'column', gap: 20, marginTop: rows.length ? 60 : 160}}>
							<Label color={MUTE}>Your goal for {stats.year + 1}</Label>
							<div style={{...headline, fontSize: rows.length ? 72 : 120, color: accent, overflowWrap: 'break-word'}}>{next}</div>
						</div>
					)}
				</>
			);
		}}
	</Scene>
);

export const PersonaScene: React.FC<SceneProps> = ({stats, accent, personal}) => (
	<Scene color={INK}>
		{({t, time}) => {
			const {title, reason} = persona(stats);
			const facts = [
				['Before 9:00', stats.habits.early],
				['After 18:00', stats.habits.late],
				['Weekend hours', stats.habits.weekend],
				['Days you moved', stats.activeDays / stats.daysElapsed],
			] as const;
			const p = pop(t, 0.5, 0.7);

			return (
				<>
					<Label color={accent}>{personal.name ? `${personal.name}, you are ${/^[AEIOU]/.test(title) ? 'an' : 'a'}` : 'Your athlete type'}</Label>
					<div
						style={{
							...headline,
							fontSize: 190,
							lineHeight: 0.92,
							color: accent,
							opacity: Math.min(1, Math.max(0, p * 2)),
							scale: String(0.7 + 0.3 * p),
							transformOrigin: 'left center',
						}}
					>
						{title}
					</div>
					<div style={{...rise(enter(t, 1.1)), fontSize: 54, lineHeight: 1.2, color: SOFT}}>{reason}</div>
					<div style={{display: 'flex', flexDirection: 'column', gap: 34, marginTop: 50}}>
						{facts.map(([label, share], i) => (
							<div key={label} style={{...rise(enter(t, 1.5 + i * 0.15)), display: 'flex', flexDirection: 'column', gap: 10}}>
								<div style={{display: 'flex', justifyContent: 'space-between', font: `500 28px ${MONO}`}}>
									<span>{label}</span>
									<span>{Math.round(share * 100)}%</span>
								</div>
								<div style={{height: 18, borderRadius: 9, background: mix(DARK, INK, 0.08)}}>
									<div style={{height: '100%', width: `${share * draw(t, 1.5 + i * 0.15, 1.2) * 100}%`, borderRadius: 9, background: accent}} />
								</div>
							</div>
						))}
					</div>
					<div style={{position: 'absolute', left: 390, top: 1500}}>
						<Athlete kind={stats.split[0].sport} color={accent} size={300} time={time} />
					</div>
				</>
			);
		}}
	</Scene>
);
