import type {Activity, LatLng, Sport} from './types';

/** Seconds between the Unix epoch and the FIT epoch (1989-12-31). */
export const FIT_EPOCH = 631065600;

const SPORTS: Record<number, Sport> = {
	1: 'run',
	2: 'ride',
	5: 'swim',
	11: 'hike',
	17: 'hike',
	21: 'ride', // e-biking
};

const MESSAGE = {session: 18, record: 20, activity: 34};
const MAX_ROUTE_POINTS = 500;

type Field = {num: number; size: number; baseType: number; offset: number};
type Definition = {global: number; little: boolean; fields: Field[]; size: number};
type Values = Record<number, number | null>;
type Sample = {time: number; point: LatLng | null; hr: number | null};

const CRC_TABLE = [
	0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00, 0x7800, 0xb401,
	0x5000, 0x9c01, 0x8801, 0x4400,
];

export const fitCrc = (bytes: Uint8Array): number => {
	let crc = 0;
	for (const byte of bytes) {
		let tmp = CRC_TABLE[crc & 0xf];
		crc = ((crc >> 4) & 0x0fff) ^ tmp ^ CRC_TABLE[byte & 0xf];
		tmp = CRC_TABLE[crc & 0xf];
		crc = ((crc >> 4) & 0x0fff) ^ tmp ^ CRC_TABLE[(byte >> 4) & 0xf];
	}
	return crc;
};

const readField = (dv: DataView, at: number, field: Field, little: boolean): number | null => {
	const base = field.baseType & 0x1f;
	const {size} = field;
	switch (base) {
		case 0:
		case 2:
		case 10:
		case 13: {
			const v = dv.getUint8(at);
			return (base === 10 ? v === 0 : v === 0xff) ? null : v;
		}
		case 1: {
			const v = dv.getInt8(at);
			return v === 0x7f ? null : v;
		}
		case 3: {
			if (size < 2) return null;
			const v = dv.getInt16(at, little);
			return v === 0x7fff ? null : v;
		}
		case 4:
		case 11: {
			if (size < 2) return null;
			const v = dv.getUint16(at, little);
			return (base === 11 ? v === 0 : v === 0xffff) ? null : v;
		}
		case 5: {
			if (size < 4) return null;
			const v = dv.getInt32(at, little);
			return v === 0x7fffffff ? null : v;
		}
		case 6:
		case 12: {
			if (size < 4) return null;
			const v = dv.getUint32(at, little);
			return (base === 12 ? v === 0 : v === 0xffffffff) ? null : v;
		}
		default:
			return null;
	}
};

type Segment = {
	sessions: Values[];
	samples: Sample[];
	/** local time minus UTC, in seconds */
	utcOffset: number | null;
};

/** Reads one FIT file section (header, records, CRC). Throws on damage. */
const readSegment = (bytes: Uint8Array, begin: number, out: Segment): number => {
	const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	if (bytes.length - begin < 14) throw new Error('File too short');
	const headerSize = dv.getUint8(begin);
	const signature = String.fromCharCode(...bytes.subarray(begin + 8, begin + 12));
	if (signature !== '.FIT' || (headerSize !== 12 && headerSize !== 14)) {
		throw new Error('Not a FIT file');
	}

	const end = begin + headerSize + dv.getUint32(begin + 4, true);
	if (end + 2 > bytes.length) throw new Error('File is truncated');
	if (fitCrc(bytes.subarray(begin, end)) !== dv.getUint16(end, true)) {
		throw new Error('Checksum mismatch');
	}

	const definitions: Definition[] = [];
	let p = begin + headerSize;
	let lastTimestamp = 0;

	const readMessage = (def: Definition, at: number, compressed: number | null): number => {
		if (at + def.size > end) throw new Error('Record runs past the end');
		const wanted =
			def.global === MESSAGE.session ||
			def.global === MESSAGE.record ||
			def.global === MESSAGE.activity;
		const values: Values = {};
		let timestamp = compressed;
		for (const field of def.fields) {
			if (field.num !== 253 && !wanted) continue;
			const v = readField(dv, at + field.offset, field, def.little);
			if (field.num === 253 && v !== null) timestamp = v;
			values[field.num] = v;
		}

		if (timestamp !== null) lastTimestamp = timestamp;

		if (def.global === MESSAGE.record && timestamp !== null) {
			const lat = values[0];
			const lng = values[1];
			out.samples.push({
				time: timestamp,
				point:
					lat != null && lng != null
						? [(lat * 180) / 2 ** 31, (lng * 180) / 2 ** 31]
						: null,
				hr: values[3] ?? null,
			});
		} else if (def.global === MESSAGE.session) {
			out.sessions.push(values);
		} else if (def.global === MESSAGE.activity && values[5] != null && timestamp !== null) {
			out.utcOffset = values[5] - timestamp;
		}

		return at + def.size;
	};

	while (p < end) {
		const header = dv.getUint8(p++);
		if (header & 0x80) {
			// compressed timestamp header
			const def = definitions[(header >> 5) & 3];
			if (!def) throw new Error('Data without definition');
			const offset = header & 0x1f;
			let timestamp = (lastTimestamp & ~0x1f) + offset;
			if (offset < (lastTimestamp & 0x1f)) timestamp += 0x20;
			p = readMessage(def, p, timestamp);
			continue;
		}

		const local = header & 0x0f;
		if (header & 0x40) {
			p++; // reserved
			const little = dv.getUint8(p++) === 0;
			const global = dv.getUint16(p, little);
			p += 2;
			const count = dv.getUint8(p++);
			const fields: Field[] = [];
			let size = 0;
			for (let i = 0; i < count; i++) {
				const fieldSize = dv.getUint8(p + 1);
				fields.push({num: dv.getUint8(p), size: fieldSize, baseType: dv.getUint8(p + 2), offset: size});
				size += fieldSize;
				p += 3;
			}

			if (header & 0x20) {
				const developerCount = dv.getUint8(p++);
				for (let i = 0; i < developerCount; i++) {
					size += dv.getUint8(p + 1);
					p += 3;
				}
			}

			definitions[local] = {global, little, fields, size};
			continue;
		}

		const def = definitions[local];
		if (!def) throw new Error('Data without definition');
		p = readMessage(def, p, null);
	}

	return end + 2;
};

const thin = (points: LatLng[]): LatLng[] => {
	const step = Math.max(1, Math.ceil(points.length / MAX_ROUTE_POINTS));
	return points.filter((_, i) => i % step === 0 || i === points.length - 1);
};

const browserOffset = (unixSeconds: number) => -new Date(unixSeconds * 1000).getTimezoneOffset() * 60;

/**
 * Returns one activity per session. A FIT file without sessions (for example a
 * monitoring file) gives an empty list. Throws if the file is damaged.
 */
export const parseFit = (bytes: Uint8Array): Activity[] => {
	const segment: Segment = {sessions: [], samples: [], utcOffset: null};
	// FIT files can be chained
	let at = 0;
	do {
		at = readSegment(bytes, at, segment);
	} while (bytes.length - at >= 14);

	const activities: Activity[] = [];
	for (const s of segment.sessions) {
		const startTime = s[2];
		const timerTime = (s[8] ?? s[7] ?? 0) / 1000;
		if (startTime == null || timerTime <= 0) continue;

		const elapsed = (s[7] ?? s[8] ?? 0) / 1000;
		const stop = startTime + Math.max(elapsed, timerTime) + 1;
		const samples = segment.samples.filter((x) => x.time >= startTime && x.time <= stop);

		const hrSeconds: Record<number, number> = {};
		let previous: {time: number; hr: number} | null = null;
		let sampledMaxHr = 0;
		for (const x of samples) {
			if (x.hr === null) continue;
			if (previous) {
				const dt = x.time - previous.time;
				// longer gaps are pauses
				if (dt > 0 && dt <= 15) hrSeconds[previous.hr] = (hrSeconds[previous.hr] ?? 0) + dt;
			}

			previous = {time: x.time, hr: x.hr};
			sampledMaxHr = Math.max(sampledMaxHr, x.hr);
		}

		const route = thin(samples.flatMap((x) => (x.point ? [x.point] : [])));
		const unix = startTime + FIT_EPOCH;

		activities.push({
			start: (unix + (segment.utcOffset ?? browserOffset(unix))) * 1000,
			type: SPORTS[s[5] ?? 0] ?? 'other',
			distance: (s[9] ?? 0) / 100,
			timerTime,
			ascent: s[22] ?? 0,
			kcal: s[11] ?? 0,
			avgHr: s[16] ?? null,
			maxHr: s[17] ?? (sampledMaxHr || null),
			...(Object.keys(hrSeconds).length ? {hrSeconds} : {}),
			...(route.length > 20 ? {route} : {}),
		});
	}

	return activities;
};
