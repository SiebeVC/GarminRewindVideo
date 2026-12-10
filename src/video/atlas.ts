import type {LatLng} from '../core/types';
import {metres, projectRoute, trimRoute} from './route';

/** Tracks starting this close together belong on the same map. */
const AREA_METRES = 50000;

/** The size of the map in the video. */
export const MAP_WIDTH = 912;
export const MAP_HEIGHT = 1200;

/** The map covers the routes that stay near the middle; this share of them, and any barely further out. */
const KEPT = 0.75;

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

/** Leaves out the long trips, so the paths close together are drawn large enough to follow. */
const nearby = (routes: LatLng[][]) => {
	const points = routes.flat();
	const middle: LatLng = [median(points.map((p) => p[0])), median(points.map((p) => p[1]))];
	const reach = routes.map((route) => route.reduce((far, p) => Math.max(far, metres(middle, p)), 0));
	const limit = [...reach].sort((a, b) => a - b)[Math.ceil(KEPT * (routes.length - 1))] * 1.15;
	return routes.filter((_, i) => reach[i] <= limit);
};

export type Atlas = {
	/** each track in map pixels, oldest first */
	tracks: [number, number][][];
	/** tracks left off the map because they go or start further away */
	elsewhere: number;
};

/**
 * The year's tracks around the place with the most of them. To hide route ends,
 * every track loses a different length (500 m to 1.5 km): one fixed length would
 * draw a neat circle around a front door that many tracks start from.
 */
export const buildAtlas = (routes: LatLng[][], hideEnds: boolean): Atlas => {
	const usable = routes
		.map((route, i) => (hideEnds ? trimRoute(route, 500 + ((i * 617) % 1000)) : route))
		.filter((route) => route.length > 1);

	let area: LatLng[][] = [];
	for (const seed of usable) {
		const near = usable.filter((route) => metres(seed[0], route[0]) <= AREA_METRES);
		if (near.length > area.length) area = near;
		if (area.length > usable.length / 2) break;
	}

	if (!area.length) return {tracks: [], elsewhere: 0};

	// project everything together, enlarge it to fill the map, then cut it back into tracks
	const shown = nearby(area);
	const {points} = projectRoute(shown.flat());
	const range = (values: number[]) => {
		const [low, high] = values.reduce(([a, b], v) => [Math.min(a, v), Math.max(b, v)], [Infinity, -Infinity]);
		return {middle: (low + high) / 2, span: high - low || 1};
	};
	const x = range(points.map((p) => p[0]));
	const y = range(points.map((p) => p[1]));
	const zoom = 0.92 * Math.min(MAP_WIDTH / x.span, MAP_HEIGHT / y.span);
	const placed = points.map(([px, py]): [number, number] => [
		MAP_WIDTH / 2 + (px - x.middle) * zoom,
		MAP_HEIGHT / 2 + (py - y.middle) * zoom,
	]);
	let from = 0;
	const tracks = shown.map((route) => placed.slice(from, (from += route.length)));

	return {tracks, elsewhere: usable.length - shown.length};
};
