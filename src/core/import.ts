import {unzipSync} from 'fflate';
import {parseFit} from './fit';
import type {Activity, ImportResult} from './types';

export type NamedSource = {name: string; read: () => Promise<Uint8Array>};

const isWanted = (name: string) => /\.(fit|zip)$/i.test(name);

export const dedupe = (activities: Activity[]) => {
	const seen = new Map<string, Activity>();
	for (const a of activities) {
		const key = `${a.start}|${a.type}|${Math.round(a.timerTime)}`;
		const existing = seen.get(key);
		// keep the copy with the most detail
		if (!existing || (!existing.route && a.route)) seen.set(key, a);
	}

	return [...seen.values()].sort((a, b) => a.start - b.start);
};

/** Adds a further import to what was loaded before; the same activity still counts once. */
export const mergeImports = (before: ImportResult | null, next: ImportResult): ImportResult => {
	if (!before) return next;
	const all = [...before.activities, ...next.activities];
	const activities = dedupe(all);
	return {
		activities,
		fitFiles: before.fitFiles + next.fitFiles,
		damaged: before.damaged + next.damaged,
		duplicates: before.duplicates + next.duplicates + (all.length - activities.length),
	};
};

/** Reads files one at a time so a large export does not sit in memory at once. */
export const importFiles = async (
	sources: NamedSource[],
	onProgress: (fitFiles: number) => void = () => {},
): Promise<ImportResult> => {
	const activities: Activity[] = [];
	let fitFiles = 0;
	let damaged = 0;

	const handle = (name: string, bytes: Uint8Array) => {
		if (/\.zip$/i.test(name)) {
			let entries: Record<string, Uint8Array>;
			try {
				entries = unzipSync(bytes, {filter: (f) => isWanted(f.name)});
			} catch {
				damaged++;
				return;
			}

			for (const [entryName, data] of Object.entries(entries)) handle(entryName, data);
			return;
		}

		fitFiles++;
		try {
			activities.push(...parseFit(bytes));
		} catch {
			damaged++;
		}

		if (fitFiles % 20 === 0) onProgress(fitFiles);
	};

	for (const source of sources) {
		if (!isWanted(source.name)) continue;
		try {
			handle(source.name, await source.read());
		} catch {
			damaged++;
		}
	}

	const unique = dedupe(activities);
	return {activities: unique, fitFiles, damaged, duplicates: activities.length - unique.length};
};
