// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	/** A hash of the code and the dictionary behind the answers a file makes: scripts/answer-code.ts writes it there. */
	const __ANSWER_CODE__: string;
	/** The built file of each language's interface text (scripts/text-files.ts) */
	const __TEXT_FILES__: Record<'en' | 'uk', string>;
	interface Window {
		/** Set by hooks.client.ts: the site's own script has been fetched. */
		pageRuns?: boolean;
		/** These two are in src/app.html, which says why. */
		loadAgain?: () => boolean;
		isMissingFile?: (error: unknown) => boolean;
		/** In src/app.html too: presses the button that was pressed before the page could answer. */
		answerPress?: () => void;
	}
	namespace App {
		interface Error {
			/** On `/api/…` answers: a short machine-readable reason, as docs/api.md lists them ("internal"). */
			error?: string;
		}
		interface Locals {
			settings: import('#lib/settings.ts').Settings;
			/** The signed-in visitor, or null. Set in hooks.server.ts from the session cookie. */
			user: import('#lib/server/users.ts').User | null;
			/** There is a session cookie, but the user database could not say whose. */
			unsure?: boolean;
		}
		// interface PageData {}
		// interface PageState {}
		// No Platform: the Cloudflare adapter no longer passes one. The databases
		// are imported from 'cloudflare:workers' (see src/cloudflare.d.ts).
	}
}

export {};
