import type {Sport} from '../core/types';

/** Shown in the video, so that viewers can find the site. A video cannot hold a clickable link. */
export const SITE = 'videorewindgarmin.vercel.app';
export const INK = '#F2F3EE';
export const DARK = '#14161B';
export const MUTE = '#8D929B';
export const LINE = '#2A2E36';
export const SOFT = '#A9AEB6';
export const BRIGHT = '#C9CDD3';
export const MONO = "'IBM Plex Mono', ui-monospace, monospace";
export const SANS = "'Bricolage Grotesque Variable', system-ui, sans-serif";
export const ACCENTS = ['#C6F432', '#FF6B4A', '#4FD1E8', '#F5D33F'];

export const SPORT_LABEL: Record<Sport, string> = {
	run: 'Running',
	ride: 'Cycling',
	swim: 'Swimming',
	hike: 'Walking & hiking',
	other: 'Strength & other',
};

export const sportColor = (sport: Sport, accent: string) =>
	({run: accent, ride: '#4FD1E8', swim: '#8C9BFF', hike: '#FF9F6B', other: '#B9B4A8'})[sport];

export const mix = (a: string, b: string, t: number) => {
	const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
	const to = channels(b);
	return (
		'#' +
		channels(a)
			.map((v, i) => Math.round(v + (to[i] - v) * t).toString(16).padStart(2, '0'))
			.join('')
	);
};

const luminance = (hex: string) => {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast ratio between two #rrggbb colours. */
export const contrast = (a: string, b: string) => {
	const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
	return (high + 0.05) / (low + 0.05);
};

/**
 * The accent is used both as text on the dark background and as a background
 * behind dark text, so a colour that is too dark is lightened until it reads.
 */
export const readableAccent = (color: string) => {
	let result = color;
	for (let step = 1; step <= 20 && contrast(result, DARK) < 4.5; step++) {
		result = mix(color, '#ffffff', step / 20);
	}
	return result;
};
