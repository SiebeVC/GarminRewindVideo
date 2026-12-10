import type {Sport} from '../core/types';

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
