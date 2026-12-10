import {registerAacEncoder} from '@mediabunny/aac-encoder';
import {canRenderMediaOnWeb, renderMediaOnWeb, renderStillOnWeb} from '@remotion/web-renderer';
import {Rewind, type RewindProps} from '../video/Rewind';
import {hasGoals} from '../video/personal';
import {FPS, framesFor, HEIGHT, WIDTH} from '../video/timing';

export const sizeOf = (format: RewindProps['format']) => ({width: WIDTH, height: format === 'square' ? WIDTH : HEIGHT});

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
	const {getBlob} = await renderMediaOnWeb({
		composition: composition(props),
		inputProps: props,
		container: 'mp4',
		muted: props.musicSrc === null,
		signal,
		onProgress: ({progress}) => onProgress(progress),
		licenseKey: import.meta.env.VITE_REMOTION_LICENSE_KEY ?? null,
		// keeps development renders out of Remotion's production usage figures
		isProduction: import.meta.env.PROD,
	});

	return getBlob();
};
