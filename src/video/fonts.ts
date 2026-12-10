import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/ibm-plex-mono/500.css';
import {useEffect, useState} from 'react';
import {useDelayRender} from 'remotion';

/** Holds back rendering until the self-hosted fonts are ready. */
export const useFonts = () => {
	const {delayRender, continueRender, cancelRender} = useDelayRender();
	const [handle] = useState(() => delayRender('Loading fonts'));

	useEffect(() => {
		Promise.all([
			document.fonts.load("800 100px 'Bricolage Grotesque Variable'"),
			document.fonts.load("500 30px 'IBM Plex Mono'"),
		])
			.then(() => continueRender(handle))
			.catch((err) => cancelRender(err));
	}, [handle, continueRender, cancelRender]);
};
