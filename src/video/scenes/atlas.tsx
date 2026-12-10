import React, {useLayoutEffect, useRef} from 'react';
import {MAP_HEIGHT as HEIGHT, MAP_WIDTH as WIDTH, type Atlas} from '../atlas';
import {draw, enter, rise} from '../motion';
import {Label, Scene, type SceneProps} from '../Scene';
import {DARK, INK, mix, SOFT} from '../theme';

/** A canvas rather than SVG: hundreds of tracks stay quick to export. */
const Tracks: React.FC<{atlas: Atlas; color: string; count: number}> = ({atlas, color, count}) => {
	const canvas = useRef<HTMLCanvasElement>(null);

	useLayoutEffect(() => {
		const context = canvas.current?.getContext('2d');
		if (!context) return;
		context.clearRect(0, 0, WIDTH, HEIGHT);
		context.strokeStyle = color;
		context.lineWidth = 5;
		context.lineJoin = context.lineCap = 'round';

		// faint when there are many, so that places visited often glow
		const strength = Math.min(0.8, Math.max(0.22, 12 / atlas.tracks.length));
		atlas.tracks.forEach((track, i) => {
			const shown = Math.min(1, count - i);
			if (shown <= 0) return;
			context.globalAlpha = strength * shown;
			context.beginPath();
			track.forEach(([x, y], j) => (j ? context.lineTo(x, y) : context.moveTo(x, y)));
			context.stroke();
		});
	});

	return <canvas ref={canvas} width={WIDTH} height={HEIGHT} />;
};

export const AllRoutes: React.FC<SceneProps & {atlas: Atlas}> = ({atlas, accent}) => (
	<Scene color={INK}>
		{({t}) => {
			const total = atlas.tracks.length;
			const count = draw(t, 0.4, 3) * total;
			const headline = {fontSize: 96, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em'} as const;

			if (!total) {
				return (
					<>
						<Label color={accent}>All your routes</Label>
						<div style={headline}>No GPS data found.</div>
					</>
				);
			}

			return (
				<>
					<Label color={accent}>All your routes</Label>
					<div style={headline}>
						<span style={{color: accent}}>{Math.round(count)}</span> {total === 1 ? 'track' : 'tracks'}, one map.
					</div>
					<div style={{width: WIDTH, height: HEIGHT, borderRadius: 20, overflow: 'hidden', background: mix(DARK, INK, 0.05)}}>
						<Tracks atlas={atlas} color={accent} count={count} />
					</div>
					{atlas.elsewhere > 0 && (
						<div style={{...rise(enter(t, 2.6)), fontSize: 42, color: SOFT}}>
							Plus {atlas.elsewhere} longer or further {atlas.elsewhere === 1 ? 'trip' : 'trips'}.
						</div>
					)}
				</>
			);
		}}
	</Scene>
);
