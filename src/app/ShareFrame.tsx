import type {PlayerRef} from '@remotion/player';
import React, {useEffect, useRef, useState} from 'react';
import {hasGoals} from '../video/personal';
import type {RewindProps} from '../video/Rewind';
import {FPS, scenesFor, type SceneTime} from '../video/timing';
import {renderImage} from './export';

/** The scene on screen at a frame. */
const sceneAt = (scenes: SceneTime[], frame: number) => {
	const index = scenes.filter((s) => frame >= Math.round(s.start * FPS)).length - 1;
	return {number: index + 1, name: scenes[index].name};
};

type Shot = {file: File; url: string; label: string};

/** Turns the frame the preview is showing into an image to share or save. */
export const ShareFrame: React.FC<{
	player: React.RefObject<PlayerRef | null>;
	props: RewindProps | null;
	disabled: boolean;
}> = ({player, props, disabled}) => {
	const [shot, setShot] = useState<Shot | null>(null);
	const [capturing, setCapturing] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const latest = useRef(props);
	latest.current = props;
	const scenes = scenesFor(props !== null && hasGoals(props.personal));

	// an image no longer matches once something changes
	useEffect(() => setShot(null), [props]);
	useEffect(() => () => void (shot && URL.revokeObjectURL(shot.url)), [shot]);

	const jumpTo = (name: string) => {
		const scene = scenes.find((s) => s.name === name);
		if (!scene) return;
		player.current?.pause();
		// near the end of the scene, when everything has appeared
		player.current?.seekTo(Math.round((scene.start + scene.duration - 0.8) * FPS));
	};

	const capture = async () => {
		if (!props || !player.current) return;
		player.current.pause();
		const frame = player.current.getCurrentFrame();
		const {number, name} = sceneAt(scenes, frame);
		setCapturing(true);
		setError(null);
		try {
			const blob = await renderImage(props, frame);
			if (latest.current !== props) return;
			const file = new File([blob], `rewind-${props.stats.year}-${String(number).padStart(2, '0')}-${name.toLowerCase()}.png`, {
				type: 'image/png',
			});
			setShot({file, url: URL.createObjectURL(file), label: `${name} at ${(frame / FPS).toFixed(1)} s`});
		} catch (err) {
			setError(`Could not make the image: ${err instanceof Error ? err.message : String(err)}`);
		} finally {
			setCapturing(false);
		}
	};

	// a separate click, because browsers only open the share sheet right after one
	const share = async () => {
		if (!shot) return;
		setError(null);
		try {
			await navigator.share({files: [shot.file]});
		} catch (err) {
			if (!(err instanceof Error && err.name === 'AbortError')) {
				setError('Sharing did not work here. Save the image instead.');
			}
		}
	};

	const canShare = shot !== null && Boolean(navigator.canShare?.({files: [shot.file]}));

	return (
		<>
			<h2>5. Share a frame</h2>
			<p className="hint">Pause the preview where you like, or jump to a scene.</p>
			<div className="row">
				<select aria-label="Jump to scene" value="" onChange={(e) => jumpTo(e.target.value)} disabled={!props}>
					<option value="" disabled>
						Jump to scene…
					</option>
					{scenes.map((s, i) => (
						<option key={s.name} value={s.name}>
							{i + 1}. {s.name}
						</option>
					))}
				</select>
				<button type="button" onClick={capture} disabled={disabled || capturing || !props}>
					{capturing ? 'Making image…' : 'Capture frame'}
				</button>
			</div>
			{error && <p className="error">{error}</p>}
			{shot && (
				<div className="shot">
					<img src={shot.url} alt={`Captured frame: ${shot.label}`} />
					<div>
						<p className="status">{shot.label}</p>
						<div className="row">
							{canShare && (
								<button type="button" className="primary" onClick={share}>
									Share
								</button>
							)}
							<a className="button" href={shot.url} download={shot.file.name}>
								Save PNG
							</a>
						</div>
					</div>
				</div>
			)}
		</>
	);
};
