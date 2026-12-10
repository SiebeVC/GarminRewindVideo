/** Builds small synthetic FIT files for tests. */
import {FIT_EPOCH, fitCrc} from '../src/core/fit';

type Type = 'enum' | 'uint8' | 'uint16' | 'uint32' | 'sint32';
type Field = [num: number, type: Type, value: number];

const TYPES: Record<Type, {size: number; base: number}> = {
	enum: {size: 1, base: 0x00},
	uint8: {size: 1, base: 0x02},
	uint16: {size: 2, base: 0x84},
	uint32: {size: 4, base: 0x86},
	sint32: {size: 4, base: 0x85},
};

const message = (global: number, fields: Field[]): number[] => {
	const bytes = [0x40, 0, 0, global & 0xff, global >> 8, fields.length];
	for (const [num, type] of fields) bytes.push(num, TYPES[type].size, TYPES[type].base);
	bytes.push(0);
	for (const [, type, value] of fields) {
		for (let i = 0; i < TYPES[type].size; i++) bytes.push((value >>> (8 * i)) & 0xff);
	}

	return bytes;
};

export type Session = {
	/** ISO time in UTC */
	start: string;
	sport?: number;
	/** metres */
	distance?: number;
	/** seconds */
	time?: number;
	ascent?: number;
	avgHr?: number;
	maxHr?: number;
	/** hours east of UTC */
	utcOffset?: number;
	points?: [number, number][];
};

export const buildFit = ({
	start,
	sport = 1,
	distance = 5000,
	time = 1500,
	ascent = 40,
	avgHr = 150,
	maxHr = 175,
	utcOffset = 0,
	points = [],
}: Session): Uint8Array => {
	const startFit = Date.parse(start) / 1000 - FIT_EPOCH;
	const data: number[] = [];
	points.forEach(([lat, lng], i) => {
		data.push(
			...message(20, [
				[253, 'uint32', startFit + i],
				[0, 'sint32', Math.round((lat * 2 ** 31) / 180)],
				[1, 'sint32', Math.round((lng * 2 ** 31) / 180)],
				[3, 'uint8', avgHr],
			]),
		);
	});
	data.push(
		...message(18, [
			[253, 'uint32', startFit + time],
			[2, 'uint32', startFit],
			[5, 'enum', sport],
			[7, 'uint32', time * 1000],
			[8, 'uint32', time * 1000],
			[9, 'uint32', distance * 100],
			[11, 'uint16', 300],
			[16, 'uint8', avgHr],
			[17, 'uint8', maxHr],
			[22, 'uint16', ascent],
		]),
		...message(34, [
			[253, 'uint32', startFit + time],
			[5, 'uint32', startFit + time + utcOffset * 3600],
		]),
	);

	const header = [14, 0x10, 0, 0, 0, 0, 0, 0, 0x2e, 0x46, 0x49, 0x54, 0, 0];
	for (let i = 0; i < 4; i++) header[4 + i] = (data.length >>> (8 * i)) & 0xff;
	const body = Uint8Array.from([...header, ...data]);
	const crc = fitCrc(body);
	return Uint8Array.from([...body, crc & 0xff, crc >> 8]);
};
