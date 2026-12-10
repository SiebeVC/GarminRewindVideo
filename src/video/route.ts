import type {LatLng} from '../core/types';

export const metres = (a: LatLng, b: LatLng) => {
	const rad = Math.PI / 180;
	const x = (b[1] - a[1]) * rad * Math.cos(((a[0] + b[0]) / 2) * rad);
	const y = (b[0] - a[0]) * rad;
	return Math.hypot(x, y) * 6371000;
};

/** Removes the first and last `trim` metres so a shared video does not show where someone lives. */
export const trimRoute = (points: LatLng[], trim: number): LatLng[] => {
	const along = [0];
	for (let i = 1; i < points.length; i++) along.push(along[i - 1] + metres(points[i - 1], points[i]));
	const total = along[along.length - 1];
	return points.filter((_, i) => along[i] >= trim && along[i] <= total - trim);
};

export type Projected = {points: [number, number][]; along: number[]; length: number};

/** Fits a track into a 1000 x 1000 box. */
export const projectRoute = (track: LatLng[]): Projected => {
	const lat0 = track.reduce((sum, p) => sum + p[0], 0) / track.length;
	const k = Math.cos((lat0 * Math.PI) / 180);
	const xy = track.map((p) => [p[1] * k, -p[0]]);
	const xs = xy.map((p) => p[0]);
	const ys = xy.map((p) => p[1]);
	const x0 = Math.min(...xs);
	const x1 = Math.max(...xs);
	const y0 = Math.min(...ys);
	const y1 = Math.max(...ys);
	const scale = 860 / Math.max(x1 - x0, y1 - y0, 1e-9);
	const ox = (1000 - (x1 - x0) * scale) / 2;
	const oy = (1000 - (y1 - y0) * scale) / 2;
	const points = xy.map((p): [number, number] => [ox + (p[0] - x0) * scale, oy + (p[1] - y0) * scale]);
	const along = [0];
	for (let i = 1; i < points.length; i++) {
		along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
	}

	return {points, along, length: along[along.length - 1]};
};

/** The part of the track up to `fraction` of its length. The last point is the current position. */
export const partialRoute = (route: Projected, fraction: number): [number, number][] => {
	const target = fraction * route.length;
	const i = route.along.findIndex((d) => d >= target);
	if (i <= 0) return fraction >= 1 ? route.points : [route.points[0]];
	const a = route.points[i - 1];
	const b = route.points[i];
	const t = (target - route.along[i - 1]) / (route.along[i] - route.along[i - 1] || 1);
	return [...route.points.slice(0, i), [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]];
};

export const toPath = (points: [number, number][]) =>
	'M' + points.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L');
