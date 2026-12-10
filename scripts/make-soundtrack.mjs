// Synthesises the built-in soundtrack (our own composition, no samples) into public/soundtrack*.mp3.
// 120 BPM, so every scene start in src/video/timing.ts falls on a beat. Lists that appear one item
// at a time (cuesFor) get a blip for each.
// There are two tracks, because the video is one scene longer when the viewer set a goal.
import {execSync} from 'node:child_process';
import {rmSync, writeFileSync} from 'node:fs';
import {cuesFor, scenesFor, secondsFor} from '../src/video/timing.ts';

const RATE = 44100;
const BEAT = 0.5;
const STEP = BEAT / 4;

// set for each track by make()
let samples, drums, backing, accents, seed;

const buffer = () => [new Float32Array(samples), new Float32Array(samples)];

const noise = () => {
	seed = (seed * 48271) % 2147483647;
	return (seed / 2147483647) * 2 - 1;
};

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const sine = (f, t) => Math.sin(2 * Math.PI * f * t);
/** a few harmonics of a sawtooth: bright without aliasing */
const saw = (f, t) => sine(f, t) + sine(2 * f, t) / 2 + sine(3 * f, t) / 3 + sine(4 * f, t) / 4 + sine(5 * f, t) / 5;

/** Adds a sound of `length` seconds at `start`; `wave` gets the time since the start. */
const add = (bus, start, length, gain, wave, pan = 0) => {
	const [left, right] = bus;
	const from = Math.max(0, Math.round(start * RATE));
	const count = Math.round(length * RATE);
	for (let i = 0; i < count && from + i < samples; i++) {
		const value = wave(i / RATE) * gain;
		left[from + i] += value * (1 - Math.max(0, pan));
		right[from + i] += value * (1 + Math.min(0, pan));
	}
};

/** noise with the low end removed */
const hiss = () => {
	let last = 0;
	return () => {
		const next = noise();
		const high = next - last;
		last = next;
		return high;
	};
};

const kick = (at, gain = 0.85, bus = drums) =>
	add(bus, at, 0.28, gain, (t) => sine(50 + 90 * Math.exp(-t * 35), t) * Math.exp(-t * 11));

const clap = (at, gain = 0.2, bus = drums) =>
	add(bus, at, 0.2, gain, (t) => noise() * (Math.exp(-t * 30) + (t > 0.012 ? Math.exp(-(t - 0.012) * 30) : 0)));

const hat = (at, gain, pan, decay = 100, bus = drums) => {
	const high = hiss();
	add(bus, at, 4 / decay, gain, (t) => high() * Math.exp(-t * decay), pan);
};

const crash = (at, gain, bus = backing) => {
	const high = hiss();
	add(bus, at, 1.4, gain, (t) => high() * Math.exp(-t * 3.2));
};

const bass = (at, midi) => {
	const f = hz(midi);
	add(backing, at, 0.2, 0.17, (t) => saw(f, t) * Math.min(1, t * 300) * Math.exp(-t * 9));
};

const stab = (at, midis, gain) => {
	midis.forEach((midi, i) => {
		const f = hz(midi);
		add(backing, at, 0.22, gain, (t) => saw(f * 1.004, t) * Math.min(1, t * 400) * Math.exp(-t * 13), i % 2 ? 0.5 : -0.5);
	});
};

const lead = (at, midi, gain) => {
	const f = hz(midi);
	const note = (t) => (sine(f, t) + 0.5 * sine(2 * f, t) + 0.2 * sine(4 * f, t)) * Math.min(1, t * 300) * Math.exp(-t * 8);
	add(backing, at, 0.4, gain, note, 0.25);
	add(backing, at + STEP * 3, 0.4, gain * 0.35, note, -0.4);
};

const pad = (at, length, midis, gain = 0.028) => {
	midis.forEach((midi, i) => {
		const f = hz(midi);
		const shape = (t) => Math.min(1, t / 0.15) * Math.min(1, (length - t) / 0.2);
		add(backing, at, length, gain, (t) => saw(f * 0.996, t) * shape(t), i % 2 ? 0.5 : -0.5);
		add(backing, at, length, gain, (t) => saw(f * 1.004, t) * shape(t), i % 2 ? -0.5 : 0.5);
	});
};

/** One of a series, each a note higher than the last. */
const tick = (at, midi) => {
	const f = hz(midi);
	add(accents, at, 0.18, 0.22, (t) => (sine(f, t) + 0.4 * sine(3 * f, t)) * Math.exp(-t * 22));
	kick(at, 0.35, accents);
	hat(at, 0.14, 0, 70, accents);
};

// C – G – Am – F, one bar (2 s) each: the bright version of a pop progression
const CHORDS = [
	{root: 36, notes: [60, 64, 67]},
	{root: 31, notes: [59, 62, 67]},
	{root: 33, notes: [60, 64, 69]},
	{root: 29, notes: [60, 65, 69]},
];
const HOOK = [
	[76, null, 79, null, 76, 74, null, 72],
	[74, null, 79, null, 74, 71, null, 74],
	[76, null, 81, null, 79, 76, null, 72],
	[77, null, 81, 79, null, 77, 76, 74],
];
const TICK_NOTES = [72, 76, 79, 84, 88, 91];

const make = (file, withGoals) => {
	const length = secondsFor(withGoals);
	const scenes = scenesFor(withGoals);
	const cuts = scenes.map((s) => s.start);
	const heart = scenes.find((s) => s.name === 'Heart');
	const outro = scenes.at(-1).start;
	samples = Math.round(RATE * length);
	drums = buffer();
	backing = buffer();
	accents = buffer();
	seed = 1;

	const BAR = BEAT * 4;
	for (let bar = 0; bar * BAR < length; bar++) {
		const index = bar % CHORDS.length;
		const chord = CHORDS[index];
		pad(bar * BAR, BAR, chord.notes);

		for (let step = 0; step < 16; step++) {
			const at = bar * BAR + step * STEP;
			if (at >= length) break;
			const intro = at < 2;
			const calm = at >= heart.start && at < heart.start + heart.duration;

			if (step % 2 === 0 && HOOK[index][step / 2] !== null) lead(at, HOOK[index][step / 2], calm ? 0.05 : 0.1);

			// the drums never stop: a kick on every beat from the first bar to the last
			if (step % 4 === 0) kick(at);
			hat(at, step % 4 === 2 ? 0 : step % 2 ? 0.045 : 0.07, step % 4 < 2 ? 0.35 : -0.35);
			if (step % 4 === 2) hat(at, 0.13, 0.2, 28); // open hat off the beat
			if (calm) {
				// a second, softer thump turns the beat into a heartbeat
				if (step % 4 === 1) kick(at + STEP / 2, 0.45);
				continue;
			}
			if (intro) continue;
			if (step % 8 === 4) clap(at);
			if (step % 4 === 2 || step === 7 || step === 15) bass(at, chord.root + (step % 8 === 6 ? 24 : 12));
			if (step === 3 || step === 6 || step === 11 || step === 14) stab(at, chord.notes, 0.04);
		}
	}

	for (const cut of cuts.slice(1)) {
		crash(cut, 0.08);
		// a short snare roll into each new scene
		for (let i = 4; i > 0; i--) clap(cut - i * STEP, 0.06 + (4 - i) * 0.03);
	}
	pad(outro, length - outro, [48, 60, 67, 72], 0.04);

	// a short blip for each item of a list that appears one by one
	const counts = new Map();
	for (const {at, scene} of cuesFor(withGoals)) {
		const n = counts.get(scene) ?? 0;
		counts.set(scene, n + 1);
		tick(at, TICK_NOTES[n % TICK_NOTES.length]);
	}

	// short fade in, long fade out, soft clipping, then normalise to -1 dB
	const out = buffer();
	let peak = 0;
	for (let c = 0; c < 2; c++) {
		for (let i = 0; i < samples; i++) {
			const t = i / RATE;
			const fade = Math.min(1, t / 0.05) * Math.min(1, (length - t) / 2);
			out[c][i] = Math.tanh((drums[c][i] * 0.85 + backing[c][i] * 0.8 + accents[c][i]) * fade);
			peak = Math.max(peak, Math.abs(out[c][i]));
		}
	}

	const wav = Buffer.alloc(44 + samples * 4);
	wav.write('RIFF', 0);
	wav.writeUInt32LE(wav.length - 8, 4);
	wav.write('WAVEfmt ', 8);
	wav.writeUInt32LE(16, 16);
	wav.writeUInt16LE(1, 20); // PCM
	wav.writeUInt16LE(2, 22); // stereo
	wav.writeUInt32LE(RATE, 24);
	wav.writeUInt32LE(RATE * 4, 28);
	wav.writeUInt16LE(4, 32);
	wav.writeUInt16LE(16, 34);
	wav.write('data', 36);
	wav.writeUInt32LE(samples * 4, 40);
	for (let i = 0; i < samples; i++) {
		wav.writeInt16LE(Math.round((out[0][i] / peak) * 0.89 * 32767), 44 + i * 4);
		wav.writeInt16LE(Math.round((out[1][i] / peak) * 0.89 * 32767), 46 + i * 4);
	}

	// report beats where the low end (the kick) cannot be heard
	let low = 0;
	const bottom = out[0].map((v) => (low += 0.02 * (v - low)));
	const level = (from) => {
		let top = 0;
		for (let i = Math.round(from * RATE); i < Math.round((from + 0.08) * RATE); i++) top = Math.max(top, Math.abs(bottom[i]));
		return top;
	};
	const beats = Array.from({length: Math.floor((length - 2) / BEAT)}, (_, i) => i * BEAT).filter((t) => t >= 0.5);
	const quiet = beats.filter((t) => level(t) < 0.15);
	console.log(`${file}: ${length} s, ${beats.length - quiet.length} of ${beats.length} beats have an audible kick`);

	writeFileSync('soundtrack.tmp.wav', wav);
	try {
		execSync(`npx remotion ffmpeg -y -i soundtrack.tmp.wav -b:a 160k public/${file}`, {stdio: 'pipe'});
	} finally {
		rmSync('soundtrack.tmp.wav');
	}
};

make('soundtrack.mp3', false);
make('soundtrack-goals.mp3', true);
