import {Player, type PlayerRef} from '@remotion/player';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import type {Units} from '../core/format';
import {mergeImports} from '../core/import';
import {sampleActivities} from '../core/sample';
import {availableYears, computeStats} from '../core/stats';
import type {ImportResult} from '../core/types';
import {BUILT_IN_MUSIC, BUILT_IN_MUSIC_WITH_GOALS} from '../video/defaults';
import {hasGoals} from '../video/personal';
import {Rewind, type RewindProps} from '../video/Rewind';
import {ACCENTS, readableAccent} from '../video/theme';
import {FPS, framesFor} from '../video/timing';
import {ColorPicker} from './ColorPicker';
import {exportProblem, renderVideo, sizeOf} from './export';
import {GarminExportHelp} from './GarminExportHelp';
import type {WorkerMessage} from './import.worker';
import {NO_ANSWERS, PersonalFields, toPersonal} from './PersonalFields';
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
	// everything imported so far; null while the demo is shown
	const [imported, setImported] = useState<ImportResult | null>(null);
	const activities = imported?.activities ?? SAMPLE;
	const isSample = imported === null;
	const [status, setStatus] = useState('');
	const [importing, setImporting] = useState(false);
	const [year, setYear] = useState(2026);
	const [title, setTitle] = useState('Garmin Rewind');
	const [units, setUnits] = useState<Units>('km');
	const [accent, setAccent] = useState(ACCENTS[0].toLowerCase());
	const [hideRouteEnds, setHideRouteEnds] = useState(true);
	const [maxHr, setMaxHr] = useState('');
	const [music, setMusic] = useState<'built-in' | 'own' | 'none'>('built-in');
	const [ownTrack, setOwnTrack] = useState<{url: string; name: string} | null>(null);
	const [answers, setAnswers] = useState(NO_ANSWERS);
	const [format, setFormat] = useState<RewindProps['format']>('vertical');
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

	const personal = useMemo(() => toPersonal(answers, units), [answers, units]);
	const withGoals = hasGoals(personal);
	const builtIn = withGoals ? BUILT_IN_MUSIC_WITH_GOALS : BUILT_IN_MUSIC;
	const musicSrc = music === 'built-in' ? builtIn : music === 'own' ? (ownTrack?.url ?? null) : null;
	const size = sizeOf(format);

	const props = useMemo<RewindProps | null>(
		() => (stats ? {stats, title, units, accent, hideRouteEnds, musicSrc, personal, format, demo: isSample} : null),
		[stats, title, units, accent, hideRouteEnds, musicSrc, personal, format, isSample],
	);

	const withSound = musicSrc !== null;
	// the page takes the colour of the video
	useEffect(() => document.documentElement.style.setProperty('--accent', readableAccent(accent)), [accent]);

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
				finish(`No activities found in these files. ${summary(data.result)}`);
			} else {
				const all = mergeImports(imported, data.result);
				const found = availableYears(all.activities);
				setImported(all);
				setYear(found.includes(year) ? year : found[0]);
				finish(summary(all));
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

	const drop = (event: React.DragEvent) => {
		// without this the browser would open the dropped file
		event.preventDefault();
		if (!busy) load([...event.dataTransfer.files]);
	};

	const useSample = () => {
		setImported(null);
		setYear(2026);
		setStatus('');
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
		<main onDragOver={(event) => event.preventDefault()} onDrop={drop}>
			<section className="panel">
				<h1>Garmin Rewind</h1>
				<p className="hint">Your files are read and rendered on this device. They are not uploaded.</p>

				<h2>1. Your activities</h2>
				<GarminExportHelp />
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
							Remove my files
						</button>
					)}
				</div>
				<p className="status" role="status">
					{status}
				</p>
				<p className="hint">
					Pick several .zip or .fit files at once, or drop them on this page. Files you add later are combined with these.
				</p>
				{isSample && (
					<p className="demo">
						<strong>You are looking at demo data.</strong> These numbers and routes are made up. Choose your files to see
						your own year.
					</p>
				)}

				<h2>2. About you</h2>
				<PersonalFields answers={answers} onChange={setAnswers} units={units} year={year} disabled={busy} />

				<h2>3. Settings</h2>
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
					<ColorPicker value={accent} onChange={setAccent} />
					<label>
						Format
						<select value={format} onChange={(e) => setFormat(e.target.value as RewindProps['format'])}>
							<option value="vertical">Vertical 9:16</option>
							<option value="square">Square 1:1</option>
						</select>
					</label>
					<label className="check">
						<input type="checkbox" checked={hideRouteEnds} onChange={(e) => setHideRouteEnds(e.target.checked)} />
						Hide where routes start and end
					</label>
				</fieldset>

				<h2>4. Export</h2>
				{problem ? (
					<p className="error">{problem}</p>
				) : (
					<div className="row">
						<button type="button" className="primary" onClick={startExport} disabled={busy || !props}>
							{isSample ? 'Create demo video' : 'Create video'}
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
						<a className="button primary" href={video.url} download={`rewind-${year}${format === 'square' ? '-square' : ''}${isSample ? '-demo' : ''}.mp4`}>
							Download MP4
						</a>{' '}
						{(video.size / 1e6).toFixed(1)} MB, made in {Math.round(video.seconds)} s
					</p>
				)}

				<ShareFrame player={player} props={props} disabled={busy} />

				<footer>
					Not affiliated with or endorsed by Garmin. Your files stay on this device. Videos are made with{' '}
					<a href="https://www.remotion.dev" target="_blank" rel="noreferrer">
						Remotion
					</a>
					, which receives a usage event for each export.
				</footer>
			</section>

			<section className="preview">
				{props ? (
					<Player
						// the player does not resize an existing instance
						key={format}
						ref={player}
						component={Rewind}
						inputProps={props}
						durationInFrames={framesFor(withGoals)}
						fps={FPS}
						compositionWidth={size.width}
						compositionHeight={size.height}
						style={
							format === 'square'
								? {width: '100%', maxWidth: 'calc(100vh - 48px)', aspectRatio: '1 / 1'}
								: {height: '100%', aspectRatio: '9 / 16', maxWidth: '100%'}
						}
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
