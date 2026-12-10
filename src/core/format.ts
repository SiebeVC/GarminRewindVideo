export type Units = 'km' | 'mi';

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const MONTHS_LONG = [
	'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
	'November', 'December',
];

export const distanceUnit = (units: Units) => (units === 'mi' ? 1609.344 : 1000);
export const heightUnit = (units: Units) => (units === 'mi' ? 0.3048 : 1);
export const heightLabel = (units: Units) => (units === 'mi' ? 'ft' : 'm');

export const formatNumber = (n: number, digits = 0) =>
	n.toLocaleString('en-US', {minimumFractionDigits: digits, maximumFractionDigits: digits});

export const formatDuration = (seconds: number) => {
	const s = Math.round(seconds);
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};

export const formatPace = (secondsPerUnit: number) => {
	const s = Math.round(secondsPerUnit);
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Dates are wall-clock times stored as UTC, see Activity.start. */
export const formatDate = (t: number) =>
	new Date(t).toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'});
