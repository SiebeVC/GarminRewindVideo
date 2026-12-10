import {importFiles} from '../core/import';
import type {ImportResult} from '../core/types';

export type WorkerMessage =
	| {type: 'progress'; fitFiles: number}
	| {type: 'done'; result: ImportResult}
	| {type: 'error'; message: string};

const post = (message: WorkerMessage) => self.postMessage(message);

self.onmessage = async (event: MessageEvent<File[]>) => {
	try {
		const sources = event.data.map((file) => ({
			name: file.name,
			read: async () => new Uint8Array(await file.arrayBuffer()),
		}));
		const result = await importFiles(sources, (fitFiles) => post({type: 'progress', fitFiles}));
		post({type: 'done', result});
	} catch (err) {
		post({type: 'error', message: err instanceof Error ? err.message : String(err)});
	}
};
