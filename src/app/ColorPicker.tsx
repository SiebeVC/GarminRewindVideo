import React, {useEffect, useRef, useState} from 'react';
import {ACCENTS, readableAccent} from '../video/theme';

const PRESETS = ACCENTS.map((color) => color.toLowerCase());
const NAMES = ['Lime', 'Coral', 'Sky', 'Sun'];

/** A dropdown with the preset colours and, next to them, any colour of your own. */
export const ColorPicker: React.FC<{value: string; onChange: (color: string) => void}> = ({value, onChange}) => {
	const [open, setOpen] = useState(false);
	const root = useRef<HTMLDivElement>(null);
	const preset = PRESETS.indexOf(value);

	useEffect(() => {
		if (!open) return;
		const away = (event: PointerEvent) => {
			if (!root.current?.contains(event.target as Node)) setOpen(false);
		};
		const escape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
		document.addEventListener('pointerdown', away);
		document.addEventListener('keydown', escape);
		return () => {
			document.removeEventListener('pointerdown', away);
			document.removeEventListener('keydown', escape);
		};
	}, [open]);

	return (
		<div className="field">
			<span>Colour</span>
			<div className="picker" ref={root}>
				<button type="button" className="picker-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
					<span className="dot" style={{background: value}} />
					<span>{preset === -1 ? 'Custom' : NAMES[preset]}</span>
					<span aria-hidden="true">▾</span>
				</button>
				{open && (
					<div className="picker-menu">
						<div className="picker-colors">
							{PRESETS.map((color, i) => (
								<button
									key={color}
									type="button"
									className="dot"
									style={{background: color}}
									aria-label={NAMES[i]}
									aria-pressed={color === value}
									title={NAMES[i]}
									onClick={() => {
										onChange(color);
										setOpen(false);
									}}
								/>
							))}
							<label className="dot custom" title="Pick your own colour" data-selected={preset === -1}>
								<input type="color" aria-label="Pick your own colour" value={value} onChange={(e) => onChange(e.target.value)} />
							</label>
						</div>
						<p className="hint">
							{readableAccent(value) === value
								? 'The rainbow circle picks any colour.'
								: 'Lightened in the video so text stays readable.'}
						</p>
					</div>
				)}
			</div>
		</div>
	);
};
