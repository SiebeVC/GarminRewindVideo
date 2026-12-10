// Synthesises the built-in soundtrack (our own composition, no samples) into public/soundtrack*.mp3.
// 120 BPM, so every scene start in src/video/timing.ts falls on a beat.
// There are two tracks, because the video is one scene longer when the viewer set a goal.
import {execSync} from 'node:child_process';
import {rmSync, writeFileSync} from 'node:fs';
import {scenesFor, secondsFor} from '../src/video/timing.ts';

const RATE = 44100;
const BEAT = 0.5;

// set for each track by make()
let LENGTH, CUTS, HEART, OUTRO, samples, left, right, seed;

const noise = () => {
	seed = (seed * 48271) % 2147483647;
	return (seed / 2147483647) * 2 - 1;
};

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** Adds a sound of `length` seconds at `start`; `wave` gets the time since the start. */
const add = (start, length, gain, wave, pan = 0) => {
	const from = Math.round(start * RATE);
	const count = Math.round(length * RATE);
	for (let i = 0; i < count && from + i < samples; i++) {
		const value = wave(i / RATE) * gain;
		left[from + i] += value * (1 - Math.max(0, pan));
		right[from + i] += value * (1 + Math.min(0, pan));
	}
};

const sine = (f, t) => Math.sin(2 * Math.PI * f * t);

const kick = (at, gain = 0.8) =>
	add(at, 0.3, gain, (t) => sine(48 + 70 * Math.exp(-t * 30), t) * Math.exp(-t * 11));

const clap = (at) => add(at, 0.18, 0.16, (t) => noise() * Math.exp(-t * 28));

const hat = (at, gain, pan) => {
	let last = 0;
	add(
		at,
		0.06,
		gain,
		(t) => {
			const next = noise();
			const high = next - last;
			last = next;
			return high * Math.exp(-t * 90);
		},
		pan,
	);
};

const crash = (at) => {
	let last = 0;
	add(at, 1.2, 0.07, (t) => {
		const next = noise();
		const high = next - last;
		last = next;
		return high * Math.exp(-t * 4);
	});
};

const bass = (at, midi) => {
	const f = hz(midi);
	add(at, BEAT / 2, 0.26, (t) => (sine(f, t) + 0.35 * sine(2 * f, t)) * Math.min(1, t * 200) * Math.exp(-t * 6));
};

const pluck = (at, midi, gain, pan) => {
	const f = hz(midi);
	const note = (t) => (sine(f, t) + 0.3 * sine(2 * f, t) + 0.1 * sine(3 * f, t)) * Math.min(1, t * 300) * Math.exp(-t * 9);
	add(at, 0.4, gain, note, pan);
	add(at + BEAT * 0.75, 0.4, gain * 0.35, note, -pan);
};

const pad = (at, length, midis) => {
	midis.forEach((midi, i) => {
		const f = hz(midi);
		const shape = (t) => Math.min(1, t / 0.4) * Math.min(1, (length - t) / 0.4);
		add(at, length, 0.05, (t) => sine(f * 0.997, t) * shape(t), i % 2 ? 0.4 : -0.4);
		add(at, length, 0.05, (t) => sine(f * 1.003, t) * shape(t), i % 2 ? -0.4 : 0.4);
	});
};

const make = (file, withGoals) => {
LENGTH = secondsFor(withGoals);
const scenes = scenesFor(withGoals);
CUTS = scenes.map((s) => s.start);
const heart = scenes.find((s) => s.name === 'Heart');
HEART = [heart.start, heart.start + heart.duration];
OUTRO = scenes.at(-1).start;
samples = Math.round(RATE * LENGTH);
left = new Float32Array(samples);
right = new Float32Array(samples);
seed = 1;

// Am – F – C – G, one bar (2 s) each
const CHORDS = [
	{root: 33, notes: [57, 60, 64]},
	{root: 29, notes: [53, 57, 60]},
	{root: 36, notes: [55, 60, 64]},
	{root: 31, notes: [55, 59, 62]},
];
const ARP = [0, 1, 2, 3, 2, 1, 2, 3];

const BAR = BEAT * 4;
for (let bar = 0; bar * BAR < LENGTH; bar++) {
	const chord = CHORDS[bar % CHORDS.length];
	pad(bar * BAR, BAR, chord.notes);

	for (let step = 0; step < 8; step++) {
		const at = bar * BAR + (step * BEAT) / 2;
		if (at >= LENGTH) break;
		const intro = at < CUTS[1];
		const calm = at >= HEART[0] && at < HEART[1];
		const outro = at >= OUTRO;

		const tones = [...chord.notes, chord.notes[0] + 12];
		pluck(at, tones[ARP[step]] + 12, calm ? 0.05 : 0.09, step % 2 ? 0.35 : -0.35);

		if (intro || outro) continue;
		if (calm) {
			// heartbeat under the heart rate scene
			if (step % 2 === 0 && step % 4 === 0) kick(at, 0.7);
			if (step % 4 === 1) kick(at, 0.4);
			continue;
		}
		if (step % 2 === 0) kick(at);
		if (step === 2 || step === 6) clap(at);
		if (at >= CUTS[2]) hat(at, step % 2 ? 0.11 : 0.05, step % 4 < 2 ? 0.3 : -0.3);
		if (step % 2 === 1) bass(at, chord.root + 12);
	}
}

for (const cut of CUTS.slice(1)) {
	crash(cut);
	kick(cut, 0.5);
}
pad(OUTRO, LENGTH - OUTRO, [45, 57, 64, 69]);

// short fade in, long fade out, then normalise to -1 dB
let peak = 0;
for (let i = 0; i < samples; i++) {
	const t = i / RATE;
	const fade = Math.min(1, t / 0.3) * Math.min(1, (LENGTH - t) / 4);
	left[i] = Math.tanh(left[i] * fade);
	right[i] = Math.tanh(right[i] * fade);
	peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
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
	wav.writeInt16LE(Math.round((left[i] / peak) * 0.89 * 32767), 44 + i * 4);
	wav.writeInt16LE(Math.round((right[i] / peak) * 0.89 * 32767), 46 + i * 4);
}

writeFileSync('soundtrack.tmp.wav', wav);
try {
	execSync(`npx remotion ffmpeg -y -i soundtrack.tmp.wav -b:a 160k public/${file}`, {stdio: 'inherit'});
} finally {
	rmSync('soundtrack.tmp.wav');
}
};

make('soundtrack.mp3', false);
make('soundtrack-goals.mp3', true);
