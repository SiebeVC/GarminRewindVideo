import React from 'react';
import {Composition} from 'remotion';
import {defaultProps} from './defaults';
import {hasGoals} from './personal';
import {Rewind} from './Rewind';
import {FPS, framesFor, HEIGHT, WIDTH} from './timing';

export const Root: React.FC = () => (
	<Composition
		id="Rewind"
		component={Rewind}
		durationInFrames={framesFor(false)}
		calculateMetadata={({props}) => ({
			durationInFrames: framesFor(hasGoals(props.personal)),
			height: props.format === 'square' ? WIDTH : HEIGHT,
		})}
		fps={FPS}
		width={WIDTH}
		height={HEIGHT}
		defaultProps={defaultProps}
	/>
);
