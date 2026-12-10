import {registerAacEncoder} from '@mediabunny/aac-encoder';
import {canRenderMediaOnWeb, renderMediaOnWeb, renderStillOnWeb} from '@remotion/web-renderer';
import {Rewind, type RewindProps} from '../video/Rewind';
import {hasGoals} from '../video/personal';
import {FPS, framesFor, HEIGHT, scenesFor, WIDTH} from '../video/timing';

export const sizeOf = (format: RewindProps['format']) => ({width: WIDTH, height: format === 'square' ? WIDTH : HEIGHT});

/** Small enough to send in a chat. Flat colours and text compress well, so 1080p stays sharp. */
// the encoder overshoots by about 8%, hence below 10 MB
const TARGET_BYTES = 8.8e6;
const AUDIO_BITRATE = 128_000;

// Some browsers (the one built into VS Code, for one) claim they can encode AAC and then fail with
// "Audio codec disabled by product policy", so always use the bundled encoder.
registerAacEncoder();

/** Returns null when this browser can export, otherwise the reason why not. */
export const exportProblem = async (withSound: boolean): Promise<string | null> => {
	const result = await canRenderMediaOnWeb({width: WIDTH, height: HEIGHT, container: 'mp4', muted: !withSound});
	if (result.canRender) return null;
	return result.issues.map((issue) => issue.message).join(' ') || 'This browser cannot export video.';
};

const composition = (props: RewindProps) => ({
	id: 'Rewind',
	component: Rewind,
	durationInFrames: framesFor(hasGoals(props.personal)),
	fps: FPS,
	...sizeOf(props.format),
	defaultProps: props,
});

/** One frame of the video as a PNG. */
export const renderImage = async (props: RewindProps, frame: number): Promise<Blob> => {
	const still = await renderStillOnWeb({composition: composition(props), inputProps: props, frame});
	return still.blob({format: 'png'});
};

export const renderVideo = async (
	props: RewindProps,
	onProgress: (fraction: number) => void,
	signal: AbortSignal,
): Promise<Blob> => {
	let frame = 0;
	const length = framesFor(hasGoals(props.personal)) / FPS;
	const {getBlob} = await renderMediaOnWeb({
		composition: composition(props),
		inputProps: props,
		container: 'mp4',
		muted: props.musicSrc === null,
		audioBitrate: AUDIO_BITRATE,
		// what is left of the size budget after the sound
		videoBitrate: Math.round((TARGET_BYTES * 8) / length - AUDIO_BITRATE),
		// fewer full frames leaves more of the budget for detail
		keyframeIntervalInSeconds: 5,
		signal,
		onProgress: ({progress, renderedFrames}) => {
			frame = renderedFrames;
			onProgress(progress);
		},
		licenseKey: import.meta.env.VITE_REMOTION_LICENSE_KEY ?? null,
		// keeps development renders out of Remotion's production usage figures
		isProduction: import.meta.env.PROD,
	}).catch((error: unknown) => {
		// say where it stopped, so a problem with particular data can be found
		const seconds = frame / FPS;
		const scene = scenesFor(hasGoals(props.personal)).filter((s) => s.start <= seconds).at(-1)!;
		const reason = error instanceof Error ? error.message : String(error);
		throw new Error(`${reason} (at ${seconds.toFixed(1)} s, scene ${scene.name})`);
	});

	return getBlob();
};
