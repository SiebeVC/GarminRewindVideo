import React from 'react';
import {Img} from 'remotion';
import {distanceUnit, formatNumber, heightLabel, heightUnit} from '../../core/format';
import {Athlete, Crossing} from '../athletes';
import {draw, enter, pop, rise} from '../motion';
import {possessive} from '../personal';
import {Label, Scene, type SceneProps} from '../Scene';
import {DARK, INK, LINE, MONO, MUTE, SOFT} from '../theme';

export const Intro: React.FC<SceneProps> = ({stats, accent, title, personal}) => (
	<Scene color={INK} center>
		{({t, time}) => (
			<div style={{display: 'flex', flexDirection: 'column', gap: 40}}>
				<Crossing kind="ride" color={SOFT} top={250} size={220} time={time} from={1.8} duration={3.8} opacity={0.35} />
				<Crossing kind="run" color={accent} top={1470} size={340} time={time} from={0.4} duration={5} />
				{personal.photo && (
					<Img
						src={personal.photo}
						style={{width: 260, height: 260, borderRadius: 130, border: `8px solid ${accent}`, scale: String(pop(t, 0.2, 0.7))}}
					/>
				)}
				<div style={rise(enter(t, 0.2))}>
					<Label color={accent}>{personal.name ? `${possessive(personal.name)} year in sport` : 'Your year in sport'}</Label>
				</div>
				<div
					style={{
						display: 'flex',
						fontSize: 380,
						fontWeight: 800,
						lineHeight: 0.8,
						letterSpacing: '-0.06em',
						marginLeft: -16,
						scale: String(1 + t * 0.008),
						transformOrigin: 'left center',
					}}
				>
					{String(stats.year)
						.split('')
						.map((digit, i) => {
							const p = pop(t, 0.35 + i * 0.12);
							return (
								<span
									key={i}
									style={{
										display: 'inline-block',
										opacity: Math.min(1, Math.max(0, p * 2)),
										translate: `0px ${(1 - p) * 160}px`,
										color: i >= 2 ? accent : INK,
									}}
								>
									{digit}
								</span>
							);
						})}
				</div>
				<div style={{...rise(enter(t, 1.1)), fontSize: 96, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1}}>
					{title}
				</div>
				<div style={{...rise(enter(t, 1.9)), fontSize: 46, color: SOFT, maxWidth: 820, lineHeight: 1.2}}>
					{stats.activeDays} days you showed up{personal.name ? `, ${personal.name}` : ''}. Let's run it back.
				</div>
			</div>
		)}
	</Scene>
);

export const Distance: React.FC<SceneProps> = ({stats, units}) => (
	<Scene color={DARK} center>
		{({t, time}) => (
			<div style={{display: 'flex', flexDirection: 'column', gap: 24}}>
				<Crossing kind="ride" color={DARK} top={1500} size={320} time={time} from={0.3} duration={5.4} />
				<Label color={DARK}>You covered</Label>
				<div style={{fontSize: 300, fontWeight: 800, lineHeight: 0.85, letterSpacing: '-0.06em', marginLeft: -10}}>
					{formatNumber((stats.distance / distanceUnit(units)) * draw(t, 0.3, 2))}
				</div>
				<div style={{fontSize: 110, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1}}>
					{units === 'mi' ? 'miles' : 'kilometres'}
				</div>
				<div style={{height: 4, background: DARK, width: `${draw(t, 2.1, 0.8) * 100}%`, margin: '36px 0 12px'}} />
				<div style={{...rise(enter(t, 2.4)), fontSize: 54, fontWeight: 600, lineHeight: 1.15}}>
					{formatNumber(stats.timerTime / 3600)} hours of activity
				</div>
				<div style={{...rise(enter(t, 2.7)), fontSize: 54, fontWeight: 400, lineHeight: 1.15}}>
					≈ {formatNumber(stats.distance / 42195)} marathons back to back
				</div>
			</div>
		)}
	</Scene>
);

const EVEREST = 8849;

export const Climb: React.FC<SceneProps> = ({stats, units, accent}) => (
	<Scene color={INK}>
		{({t, time}) => {
			const c = draw(t, 0.3, 2.2);
			const walked = draw(time, 0.5, 5);
			const everests = stats.ascent / EVEREST;
			const top = Math.max(1, Math.ceil(everests));
			const step = Math.ceil(top / 12);
			const marks = Array.from({length: Math.floor(top / step)}, (_, i) => (i + 1) * step);
			return (
				<div style={{display: 'flex', gap: 40}}>
					<svg width={700} height={500} viewBox="0 0 700 500" style={{position: 'absolute', left: 0, top: 1360}}>
						<path d="M0 500L470 80L540 150L590 120L700 260L700 500Z" fill={LINE} />
						<path d="M418 126L470 80L540 150L508 140L486 164L462 132Z" fill={INK} />
					</svg>
					<div style={{position: 'absolute', left: 20 + walked * 340 - 100, top: 1360 + 500 - walked * 304 - 192}}>
						<Athlete kind="hike" color={accent} size={200} time={time} />
					</div>
					<div style={{display: 'flex', flexDirection: 'column', gap: 24, paddingTop: 80, flex: 1}}>
						<Label color={accent}>You climbed</Label>
						<div style={{fontSize: 200, fontWeight: 800, lineHeight: 0.85, letterSpacing: '-0.05em'}}>
							{formatNumber((stats.ascent / heightUnit(units)) * c)}
						</div>
						<div style={{fontSize: 80, fontWeight: 600}}>{units === 'mi' ? 'feet' : 'metres'} up</div>
						<div style={{...rise(enter(t, 2.4)), fontSize: 60, lineHeight: 1.15, marginTop: 60, maxWidth: 560}}>
							That's Everest <span style={{color: accent, fontWeight: 800}}>{formatNumber(everests, 1)}×</span> from sea
							level.
						</div>
					</div>
					<div style={{position: 'relative', width: 220, height: 1380, borderLeft: `2px solid ${LINE}`}}>
						{marks.map((mark) => (
							<div
								key={mark}
								style={{
									position: 'absolute',
									left: 0,
									width: 218,
									bottom: `${(mark / top) * 100}%`,
									borderTop: `2px dashed ${MUTE}`,
									font: `500 22px ${MONO}`,
									color: MUTE,
									paddingTop: 6,
									textAlign: 'right',
								}}
							>
								{mark}× ▲
							</div>
						))}
						<div
							style={{
								position: 'absolute',
								left: 24,
								width: 110,
								bottom: 0,
								height: `${((c * everests) / top) * 100}%`,
								background: accent,
								borderRadius: '6px 6px 0 0',
							}}
						/>
					</div>
				</div>
			);
		}}
	</Scene>
);

export const Outro: React.FC<SceneProps> = ({stats, units, accent, title, personal}) => (
	<Scene color={INK}>
		{({t, time}) => {
			const cells = [
				[formatNumber(stats.distance / distanceUnit(units)), units],
				[formatNumber(stats.timerTime / 3600), 'hours'],
				[formatNumber(stats.ascent / heightUnit(units)), `${heightLabel(units)} climbed`],
				[formatNumber(stats.count), 'activities'],
				[formatNumber(stats.activeDays), 'active days'],
				[formatNumber(stats.kcal), 'kcal'],
			];
			return (
				<>
					<Crossing kind="run" color={accent} top={1600} size={230} time={time} from={0.2} duration={3.6} />
					<Crossing kind="ride" color={INK} top={1600} size={230} time={time} from={1.5} duration={3.6} />
					<Crossing kind="hike" color={MUTE} top={1600} size={230} time={time} from={2.8} duration={3.6} />
					<div style={{...rise(enter(t, 0.1)), display: 'flex', alignItems: 'baseline', justifyContent: 'space-between'}}>
						<span style={{fontSize: personal.name.length > 12 ? 56 : 80, fontWeight: 800, letterSpacing: '-0.05em', lineHeight: 0.9}}>
							{personal.name || title}
						</span>
						<span style={{fontSize: 120, fontWeight: 800, letterSpacing: '-0.05em', lineHeight: 0.9, color: accent}}>
							{stats.year}
						</span>
					</div>
					<div style={{display: 'flex', flexWrap: 'wrap', marginTop: 40, borderTop: `2px solid ${LINE}`}}>
						{cells.map(([value, label], i) => (
							<div
								key={label}
								style={{
									...rise(enter(t, 0.4 + i * 0.12)),
									width: '50%',
									boxSizing: 'border-box',
									padding: '56px 0',
									borderBottom: `2px solid ${LINE}`,
									display: 'flex',
									flexDirection: 'column',
									gap: 8,
								}}
							>
								<span
									style={{
										fontSize: 108,
										fontWeight: 800,
										letterSpacing: '-0.04em',
										lineHeight: 0.9,
										color: i === 0 ? accent : INK,
									}}
								>
									{value}
								</span>
								<span style={{font: `500 28px ${MONO}`, letterSpacing: '0.08em', textTransform: 'uppercase', color: MUTE}}>
									{label}
								</span>
							</div>
						))}
					</div>
					<div style={{...rise(enter(t, 1.6)), display: 'flex', alignItems: 'center', gap: 32, marginTop: 40}}>
						{personal.photo && <Img src={personal.photo} style={{width: 170, height: 170, borderRadius: 85}} />}
						<div style={{flex: 1, fontSize: personal.photo || personal.name ? 68 : 84, fontWeight: 700, letterSpacing: '-0.03em'}}>
							See you in {stats.year + 1}
							{personal.name ? `, ${personal.name}` : ''}
							<span style={{color: accent}}>.</span>
						</div>
					</div>
				</>
			);
		}}
	</Scene>
);
