import {Player, type PlayerRef} from '@remotion/player';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import type {Units} from '../core/format';
import {sampleActivities} from '../core/sample';
import {availableYears, computeStats} from '../core/stats';
import type {Activity, ImportResult} from '../core/types';
import {BUILT_IN_MUSIC} from '../video/defaults';
import {Rewind, type RewindProps} from '../video/Rewind';
import {ACCENTS} from '../video/theme';
import {DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH} from '../video/timing';
import {exportProblem, renderVideo} from './export';
import type {WorkerMessage} from './import.worker';
import {ShareFrame} from './ShareFrame';

const SAMPLE = sampleActivities();

const summary = ({fitFiles, activities, duplicates, damaged}: ImportResult) =>
	[
		`${fitFiles} FIT files`,
		`${activities.length} activities`,
		duplicates ? `${duplicates} duplicates skipped` : '',
		damaged ? `${damaged} unreadable files skipped` : '',
	]
		.filter(Boolean)
		.join(' · ');

export const App: React.FC = () => {
	const [activities, setActivities] = useState<Activity[]>(SAMPLE);
	const [isSample, setIsSample] = useState(true);
	const [status, setStatus] = useState('Showing sample data');
	const [importing, setImporting] = useState(false);
	const [year, setYear] = useState(2026);
	const [title, setTitle] = useState('Garmin Rewind');
	const [units, setUnits] = useState<Units>('km');
	const [accent, setAccent] = useState(ACCENTS[0]);
	const [hideRouteEnds, setHideRouteEnds] = useState(true);
	const [maxHr, setMaxHr] = useState('');
	const [music, setMusic] = useState<'built-in' | 'own' | 'none'>('built-in');
	const [ownTrack, setOwnTrack] = useState<{url: string; name: string} | null>(null);
	const [problem, setProblem] = useState<string | null>(null);
	const [rendering, setRendering] = useState<number | null>(null);
	const [video, setVideo] = useState<{url: string; size: number; seconds: number} | null>(null);
	const [exportError, setExportError] = useState<string | null>(null);
	const abort = useRef<AbortController | null>(null);
	const player = useRef<PlayerRef>(null);

	const years = useMemo(() => availableYears(activities), [activities]);
	const stats = useMemo(() => {
		const override = Number(maxHr);
		return computeStats(activities, year, override >= 100 && override <= 230 ? override : null);
	}, [activities, year, maxHr]);

	const musicSrc = music === 'built-in' ? BUILT_IN_MUSIC : music === 'own' ? (ownTrack?.url ?? null) : null;

	const props = useMemo<RewindProps | null>(
		() => (stats ? {stats, title, units, accent, hideRouteEnds, musicSrc} : null),
		[stats, title, units, accent, hideRouteEnds, musicSrc],
	);

	const withSound = musicSrc !== null;
	useEffect(() => {
		exportProblem(withSound).then(setProblem, (err) => setProblem(String(err)));
	}, [withSound]);

	useEffect(() => () => void (ownTrack && URL.revokeObjectURL(ownTrack.url)), [ownTrack]);

	// a finished video no longer matches once something changes
	useEffect(() => setVideo(null), [props]);
	useEffect(() => () => void (video && URL.revokeObjectURL(video.url)), [video]);

	const load = (files: File[]) => {
		if (!files.length) return;
		setImporting(true);
		setStatus('Reading files…');
		const worker = new Worker(new URL('./import.worker.ts', import.meta.url), {type: 'module'});
		const finish = (message: string) => {
			setStatus(message);
			setImporting(false);
			worker.terminate();
		};

		worker.onerror = (event) => finish(`Could not read files: ${event.message}`);
		worker.onmessage = ({data}: MessageEvent<WorkerMessage>) => {
			if (data.type === 'progress') {
				setStatus(`Reading… ${data.fitFiles} files`);
			} else if (data.type === 'error') {
				finish(`Could not read files: ${data.message}`);
			} else if (!data.result.activities.length) {
				finish(`No activities found. ${summary(data.result)}`);
			} else {
				const found = availableYears(data.result.activities);
				setActivities(data.result.activities);
				setIsSample(false);
				setYear(found.includes(year) ? year : found[0]);
				finish(summary(data.result));
			}
		};

		worker.postMessage(files);
	};

	const pick = (event: React.ChangeEvent<HTMLInputElement>) => {
		const files = [...(event.target.files ?? [])];
		event.target.value = '';
		load(files);
	};

	const pickTrack = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (file) setOwnTrack({url: URL.createObjectURL(file), name: file.name});
	};

	const useSample = () => {
		setActivities(SAMPLE);
		setIsSample(true);
		setYear(2026);
		setStatus('Showing sample data');
	};

	const startExport = async () => {
		if (!props) return;
		abort.current = new AbortController();
		setExportError(null);
		setVideo(null);
		setRendering(0);
		const started = performance.now();
		try {
			const blob = await renderVideo(props, setRendering, abort.current.signal);
			setVideo({url: URL.createObjectURL(blob), size: blob.size, seconds: (performance.now() - started) / 1000});
		} catch (err) {
			if (!abort.current.signal.aborted) setExportError(err instanceof Error ? err.message : String(err));
		} finally {
			setRendering(null);
		}
	};

	const busy = importing || rendering !== null;

	return (
		<main>
			<section className="panel">
				<h1>Garmin Rewind</h1>
				<p className="hint">Your files are read and rendered on this device. They are not uploaded.</p>

				<h2>1. Your activities</h2>
				<div className="row">
					<label className="button primary">
						Choose .fit / .zip
						<input type="file" multiple accept=".fit,.zip" onChange={pick} disabled={busy} />
					</label>
					<label className="button">
						Choose folder
						<input type="file" multiple onChange={pick} disabled={busy} {...{webkitdirectory: ''}} />
					</label>
					{!isSample && (
						<button type="button" onClick={useSample} disabled={busy}>
							Sample
						</button>
					)}
				</div>
				<p className="status" role="status">
					{status}
				</p>

				<h2>2. Settings</h2>
				<fieldset disabled={busy}>
					<label>
						Year
						<select value={year} onChange={(e) => setYear(Number(e.target.value))}>
							{years.map((y) => (
								<option key={y}>{y}</option>
							))}
						</select>
					</label>
					<label>
						Title
						<input type="text" value={title} maxLength={24} onChange={(e) => setTitle(e.target.value)} />
					</label>
					<label>
						Units
						<select value={units} onChange={(e) => setUnits(e.target.value as Units)}>
							<option value="km">km</option>
							<option value="mi">mi</option>
						</select>
					</label>
					<label>
						Max heart rate
						<input
							type="number"
							value={maxHr}
							min={100}
							max={230}
							placeholder="from files"
							onChange={(e) => setMaxHr(e.target.value)}
						/>
					</label>
					<label>
						Music
						<select value={music} onChange={(e) => setMusic(e.target.value as typeof music)}>
							<option value="built-in">Built-in track</option>
							<option value="own">My own file</option>
							<option value="none">No music</option>
						</select>
					</label>
					{music === 'own' && (
						<>
							<label className="button">
								{ownTrack ? ownTrack.name : 'Choose audio file'}
								<input type="file" accept="audio/*" onChange={pickTrack} disabled={busy} />
							</label>
							<p className="hint">Only share videos with music you are allowed to use.</p>
						</>
					)}
					<div className="row" role="radiogroup" aria-label="Accent colour">
						{ACCENTS.map((color) => (
							<button
								key={color}
								type="button"
								role="radio"
								aria-checked={color === accent}
								aria-label={color}
								className="swatch"
								style={{background: color}}
								onClick={() => setAccent(color)}
							/>
						))}
					</div>
					<label className="check">
						<input type="checkbox" checked={hideRouteEnds} onChange={(e) => setHideRouteEnds(e.target.checked)} />
						Hide the first and last 500 m of the route
					</label>
				</fieldset>

				<h2>3. Export</h2>
				{problem ? (
					<p className="error">{problem}</p>
				) : (
					<div className="row">
						<button type="button" className="primary" onClick={startExport} disabled={busy || !props}>
							Create video
						</button>
						{rendering !== null && (
							<button type="button" onClick={() => abort.current?.abort()}>
								Cancel
							</button>
						)}
					</div>
				)}
				{rendering !== null && (
					<>
						<progress value={rendering} max={1} />
						<p className="status">{Math.round(rendering * 100)}% · keep this tab open</p>
					</>
				)}
				{exportError && <p className="error">Export failed: {exportError}</p>}
				{video && (
					<p className="status">
						<a className="button primary" href={video.url} download={`rewind-${year}.mp4`}>
							Download MP4
						</a>{' '}
						{(video.size / 1e6).toFixed(1)} MB, made in {Math.round(video.seconds)} s
					</p>
				)}

				<ShareFrame player={player} props={props} disabled={busy} />
			</section>

			<section className="preview">
				{props ? (
					<Player
						ref={player}
						component={Rewind}
						inputProps={props}
						durationInFrames={DURATION_IN_FRAMES}
						fps={FPS}
						compositionWidth={WIDTH}
						compositionHeight={HEIGHT}
						style={{height: '100%', aspectRatio: `${WIDTH} / ${HEIGHT}`, maxWidth: '100%'}}
						controls
						loop
						acknowledgeRemotionLicense={false}
					/>
				) : (
					<p>No activities in {year}.</p>
				)}
			</section>
		</main>
	);
};
