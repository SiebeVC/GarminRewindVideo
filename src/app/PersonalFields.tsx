import React, {useState} from 'react';
import {distanceUnit, type Units} from '../core/format';
import type {Personal} from '../video/personal';

/** The form as typed; goal distances are in the chosen units. */
export type Answers = {name: string; photo: string | null; run: string; ride: string; days: string; nextGoal: string};

export const NO_ANSWERS: Answers = {name: '', photo: null, run: '', ride: '', days: '', nextGoal: ''};

const positive = (text: string) => (Number(text) > 0 ? Number(text) : null);

export const toPersonal = (answers: Answers, units: Units): Personal => {
	const metres = (text: string) => {
		const value = positive(text);
		return value === null ? null : value * distanceUnit(units);
	};

	return {
		name: answers.name.trim(),
		photo: answers.photo,
		goals: {run: metres(answers.run), ride: metres(answers.ride), activeDays: positive(answers.days)},
		nextGoal: answers.nextGoal,
	};
};

/** Cuts the middle square out of a picture and scales it down. */
const squarePhoto = async (file: File): Promise<string> => {
	const image = await createImageBitmap(file, {imageOrientation: 'from-image'});
	const side = Math.min(image.width, image.height);
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 600;
	canvas
		.getContext('2d')!
		.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 600, 600);
	image.close();
	// a data URL needs no clean-up and renders like any other image
	return canvas.toDataURL('image/jpeg', 0.9);
};

export const PersonalFields: React.FC<{
	answers: Answers;
	onChange: React.Dispatch<React.SetStateAction<Answers>>;
	units: Units;
	year: number;
	disabled: boolean;
}> = ({answers, onChange, units, year, disabled}) => {
	const [error, setError] = useState<string | null>(null);
	// from the latest answers: a photo arrives after the viewer may have typed more
	const set = (change: Partial<Answers>) => onChange((latest) => ({...latest, ...change}));

	const pickPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (!file) return;
		setError(null);
		try {
			set({photo: await squarePhoto(file)});
		} catch {
			setError('This picture could not be read. Try a JPEG or PNG.');
		}
	};

	const goal = (label: string, key: 'run' | 'ride' | 'days') => (
		<label>
			{label}
			<input
				type="number"
				min={0}
				placeholder="no goal"
				value={answers[key]}
				onChange={(e) => set({[key]: e.target.value})}
			/>
		</label>
	);

	return (
		<fieldset disabled={disabled}>
			<label>
				Name
				<input type="text" maxLength={18} placeholder="optional" value={answers.name} onChange={(e) => set({name: e.target.value})} />
			</label>
			<div className="row">
				{answers.photo && <img className="avatar" src={answers.photo} alt="Your photo" />}
				<label className="button">
					{answers.photo ? 'Change photo' : 'Add photo'}
					<input type="file" accept="image/*" onChange={pickPhoto} disabled={disabled} />
				</label>
				{answers.photo && (
					<button type="button" onClick={() => set({photo: null})}>
						Remove
					</button>
				)}
			</div>
			{error && <p className="error">{error}</p>}
			<p className="hint">Goals for {year}. Fill in any to add a goals scene.</p>
			{goal(`Run (${units})`, 'run')}
			{goal(`Ride (${units})`, 'ride')}
			{goal('Active days', 'days')}
			<label>
				Goal {year + 1}
				<input
					type="text"
					maxLength={40}
					placeholder="e.g. a marathon"
					value={answers.nextGoal}
					onChange={(e) => set({nextGoal: e.target.value})}
				/>
			</label>
		</fieldset>
	);
};
