import React from 'react';

/** How to request the full account export from Garmin. */
export const GarminExportHelp: React.FC = () => (
	<details className="help">
		<summary>How do I get my data from Garmin?</summary>
		<ol>
			<li>
				In a web browser (not the phone app), open{' '}
				<a href="https://www.garmin.com/account/datamanagement/" target="_blank" rel="noreferrer">
					Garmin’s data management page
				</a>{' '}
				and sign in.
			</li>
			<li>
				Choose <strong>Export Your Data</strong>, then <strong>Request Data Export</strong>.
			</li>
			<li>Wait for Garmin’s email with a download link. Often about two days, sometimes up to 30.</li>
			<li>Download the ZIP soon, then choose it below or drop it on this page. No need to unpack it.</li>
		</ol>
		<p>
			Very large export not loading? Unpack it and use <strong>Choose folder</strong> on the <code>DI_CONNECT</code>{' '}
			folder.
		</p>
		<p>
			The ZIP holds all the personal data Garmin has about you, so keep it private. This app reads only the activity
			files in it, on your device.
		</p>
	</details>
);
