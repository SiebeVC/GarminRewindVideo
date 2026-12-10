import React from 'react';
import {Composition} from 'remotion';
import {defaultProps} from './defaults';
import {Rewind} from './Rewind';
import {DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH} from './timing';

export const Root: React.FC = () => (
	<Composition
		id="Rewind"
		component={Rewind}
		durationInFrames={DURATION_IN_FRAMES}
		fps={FPS}
		width={WIDTH}
		height={HEIGHT}
		defaultProps={defaultProps}
	/>
);
