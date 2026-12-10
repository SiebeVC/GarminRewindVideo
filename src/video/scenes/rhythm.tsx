import React from 'react';
import {formatDate, formatNumber, MONTHS, MONTHS_LONG} from '../../core/format';
import {Athlete, Crossing} from '../athletes';
import {draw, enter, pop, rise} from '../motion';
import {Label, Scene, type SceneProps} from '../Scene';
import {BRIGHT, DARK, INK, LINE, mix, MONO, MUTE, SOFT, SPORT_LABEL, sportColor} from '../theme';

const headline = {fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em'} as const;
const DAY = 86400000;

export const Months: React.FC<SceneProps> = ({stats, accent}) => (
	<Scene color={INK}>
		{({t}) => {
			const max = Math.max(...stats.months.map((m) => m.hours)) || 1;
			return (
				<>
					<Label color={accent}>Month by month</Label>
					<div style={{...headline, fontSize: 88}}>
						{MONTHS_LONG[stats.bestMonth]} went big:{' '}
						<span style={{color: accent}}>{formatNumber(stats.months[stats.bestMonth].hours)} hours</span>
					</div>
					<div style={{display: 'flex', flexDirection: 'column', gap: 18, marginTop: 30}}>
						{stats.months.map((month, i) => {
							const p = draw(t, 0.4 + i * 0.09, 1);
							const best = i === stats.bestMonth;
							return (
								<div
									key={i}
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: 20,
										opacity: best || t < 2.6 ? 1 : 0.45 + 0.55 * (1 - enter(t, 2.6)),
									}}
								>
									<span style={{font: `500 28px ${MONO}`, color: best ? accent : MUTE, width: 90}}>{MONTHS[i]}</span>
									<div style={{flex: 1}}>
										<div style={{height: 78, display: 'flex', gap: 3, width: `${(month.hours / max) * 100 * p}%`}}>
											{stats.split
												.filter((s) => month.bySport[s.sport])
												.map((s) => (
													<div
														key={s.sport}
														style={{
															flex: month.bySport[s.sport],
															background: sportColor(s.sport, accent),
															borderRadius: 4,
														}}
													/>
												))}
										</div>
									</div>
									<span style={{font: `500 28px ${MONO}`, textAlign: 'right', width: 110, opacity: p}}>
										{formatNumber(month.hours)}h
									</span>
								</div>
							);
						})}
					</div>
					<div style={{display: 'flex', flexWrap: 'wrap', gap: '14px 30px', marginTop: 20, ...rise(enter(t, 1.8))}}>
						{stats.split.map((s) => (
							<span
								key={s.sport}
								style={{display: 'flex', alignItems: 'center', gap: 12, font: `500 24px ${MONO}`, color: BRIGHT}}
							>
								<span style={{width: 18, height: 18, borderRadius: 4, background: sportColor(s.sport, accent)}} />
								{SPORT_LABEL[s.sport]}
							</span>
						))}
					</div>
				</>
			);
		}}
	</Scene>
);

export const Split: React.FC<SceneProps> = ({stats, accent}) => (
	<Scene color={INK}>
		{({t, time}) => {
			const top = stats.split[0];
			return (
				<>
					<Label color={accent}>How you moved</Label>
					<div style={{...headline, fontSize: 100}}>
						<span style={{color: sportColor(top.sport, accent)}}>{SPORT_LABEL[top.sport]}</span> ran the show.
					</div>
					<div style={{display: 'flex', height: 120, gap: 6, marginTop: 30, width: `${draw(t, 0.5, 1.4) * 100}%`}}>
						{stats.split.map((s) => (
							<div key={s.sport} style={{flex: s.share, background: sportColor(s.sport, accent), borderRadius: 8}} />
						))}
					</div>
					<div style={{display: 'flex', flexDirection: 'column', marginTop: 30}}>
						{stats.split.map((s, i) => (
							<div
								key={s.sport}
								style={{
									...rise(enter(t, 1.1 + i * 0.16), 40),
									position: 'relative',
									display: 'flex',
									alignItems: 'baseline',
									gap: 24,
									padding: '40px 0',
									borderTop: `2px solid ${LINE}`,
								}}
							>
								<span
									style={{
										width: 250,
										fontSize: 110,
										fontWeight: 800,
										letterSpacing: '-0.04em',
										color: sportColor(s.sport, accent),
									}}
								>
									{Math.round(s.share * 100 * draw(t, 1.1 + i * 0.16, 1.2))}%
								</span>
								<span style={{display: 'flex', flexDirection: 'column', gap: 6}}>
									<span style={{fontSize: 46, fontWeight: 600}}>{SPORT_LABEL[s.sport]}</span>
									<span style={{font: `500 26px ${MONO}`, color: SOFT}}>
										{formatNumber(s.hours)} h · {s.sessions} sessions
									</span>
								</span>
								<div style={{position: 'absolute', right: 0, top: 36}}>
									<Athlete kind={s.sport} color={sportColor(s.sport, accent)} size={140} time={time} />
								</div>
							</div>
						))}
					</div>
				</>
			);
		}}
	</Scene>
);

export const Calendar: React.FC<SceneProps> = ({stats, accent}) => (
	<Scene color={INK}>
		{({t}) => {
			const shades = [
				mix(DARK, INK, 0.09),
				mix(DARK, accent, 0.3),
				mix(DARK, accent, 0.55),
				mix(DARK, accent, 0.8),
				accent,
			];
			return (
				<>
					<Label color={accent}>Every day, mapped</Label>
					<div style={{...headline, fontSize: 96}}>
						<span style={{color: accent}}>{Math.round(stats.activeDays * draw(t, 0.4, 2.4))}</span> of{' '}
						{stats.daysElapsed} days, you moved.
					</div>
					<div style={{display: 'flex', flexDirection: 'column', gap: 8, marginTop: 40}}>
						{stats.calendar.map((row, m) => (
							<div key={m} style={{display: 'flex', gap: 4, alignItems: 'center'}}>
								<span style={{font: `500 22px ${MONO}`, color: MUTE, width: 68}}>{MONTHS[m]}</span>
								{row.map((level, d) => {
									const p = pop(t, 0.4 + ((m * 31 + d) / 372) * 2.2, 0.4);
									return (
										<div
											key={d}
											style={{
												flex: 1,
												height: 72,
												borderRadius: 5,
												background: level < 0 ? 'transparent' : shades[level],
												opacity: Math.min(1, Math.max(0, p)),
												scale: String(0.4 + 0.6 * p),
											}}
										/>
									);
								})}
							</div>
						))}
					</div>
					<div
						style={{
							display: 'flex',
							alignItems: 'center',
							gap: 10,
							font: `500 22px ${MONO}`,
							color: MUTE,
							...rise(enter(t, 2.6)),
						}}
					>
						<span style={{marginRight: 6}}>Rest</span>
						{shades.map((c, i) => (
							<span key={i} style={{width: 30, height: 30, borderRadius: 4, background: c}} />
						))}
						<span style={{marginLeft: 6}}>2.5 h+</span>
					</div>
				</>
			);
		}}
	</Scene>
);

export const Streak: React.FC<SceneProps> = ({stats}) => (
	<Scene color={DARK} center>
		{({t, time}) => {
			const {days, from, to} = stats.streak;
			const cells = Math.min(days, 60);
			return (
				<div style={{display: 'flex', flexDirection: 'column', gap: 24}}>
					<Crossing kind="run" color={DARK} top={1580} size={280} time={time} from={0.3} duration={5.4} />
					<Label color={DARK}>Longest streak</Label>
					<div style={{display: 'flex', alignItems: 'baseline', gap: 24}}>
						<span style={{fontSize: 400, fontWeight: 800, lineHeight: 0.8, letterSpacing: '-0.06em', marginLeft: -14}}>
							{Math.round(days * draw(t, 0.3, 1.8))}
						</span>
						<span style={{fontSize: 90, fontWeight: 700, lineHeight: 1}}>
							{days === 1 ? 'day' : 'days'}
							<br />
							in a row
						</span>
					</div>
					<div style={{display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 20}}>
						{Array.from({length: cells}, (_, i) => {
							const p = pop(t, 0.3 + (i / cells) * 1.8, 0.35);
							return (
								<div
									key={i}
									style={{
										width: 53,
										height: 53,
										borderRadius: 6,
										background: DARK,
										opacity: Math.min(1, Math.max(0, p)),
										scale: String(p),
									}}
								/>
							);
						})}
					</div>
					<div style={{font: `500 30px ${MONO}`, ...rise(enter(t, 0.6))}}>
						{formatDate(from)} → {formatDate(to)}
					</div>
					<div style={{height: 4, background: DARK, width: `${draw(t, 2.2, 0.7) * 100}%`, margin: '40px 0 10px'}} />
					<div style={{...rise(enter(t, 2.5)), fontSize: 56, fontWeight: 600, lineHeight: 1.15}}>
						Busiest week: {formatNumber(stats.busiestWeek.hours, 1)} hours
						<br />
						<span style={{fontWeight: 400}}>
							{formatDate(stats.busiestWeek.from)} – {formatDate(stats.busiestWeek.from + 6 * DAY)}
						</span>
					</div>
				</div>
			);
		}}
	</Scene>
);
