// Plays a text part by part, one sound file for each page of a story or
// paragraph of a modern text, and goes on to the next by itself. PlayerBar.svelte
// is its bar; Story.svelte and /modern-texts/<text> have a button at each part.
import { untrack } from 'svelte';
import { messagesFor } from '#lib/i18n.ts';
import { useRadio } from '#lib/radio.svelte.ts';
import { useSettings } from '#lib/settings.ts';
import { useToasts } from '#lib/toasts.ts';
import { takeTurn } from '#lib/turn.ts';

const SPEEDS = [1, 0.75];

export class PartPlayer {
	/** The files can be fetched. False on the server, and for a text nobody reads. */
	ready = $state(false);
	/** The part being played, or the one the player will start from. */
	current = $state(0);
	playing = $state(false);
	/** How much of the whole has been played, 0 to 1. */
	progress = $state(0);
	speed = $state(1);

	#audio: HTMLAudioElement | null = null;
	#sounds: () => readonly string[];
	#heard: (index: number) => void;
	#settings = useSettings();
	#toaster = useToasts();
	#radio = useRadio();
	/** What the next sound of the page calls (turn.ts): one and the same for every part. */
	readonly #hush = () => this.#audio?.pause();

	/** To be made while a component is: `sounds` are its files, and `heard` is told of each played to its end. */
	constructor(sounds: () => readonly string[], heard: (index: number) => void = () => {}) {
		this.#sounds = sounds;
		this.#heard = heard;
		// Again when another text takes this one's place on the same page
		$effect(() => {
			const [first] = this.#sounds();
			return untrack(() => this.#start(first));
		});
		// The radio switched on over the text: it stopped for the text, and the
		// text stops for it. Both sounded at full strength until 2026-12-27.
		$effect(() => {
			if (this.#radio.on) untrack(this.#hush);
		});
	}

	get total(): number {
		return this.#sounds().length;
	}

	#start(first: string | undefined): () => void {
		this.ready = this.playing = false;
		this.current = this.progress = 0;
		// The recordings may not be on the site yet: ask for the first one before
		// showing the player at all. A text nobody reads has '' for an address,
		// which would ask for this page itself and be answered.
		let gone = false;
		if (first) {
			void fetch(first, { method: 'HEAD' })
				.then((answer) => {
					if (gone || !answer.ok) return;
					const audio = new Audio();
					audio.preload = 'none';
					audio.addEventListener('play', () => (this.playing = true));
					audio.addEventListener('pause', () => (this.playing = false));
					audio.addEventListener('timeupdate', () => {
						const done = audio.duration ? audio.currentTime / audio.duration : 0;
						this.progress = (this.current + done) / this.total;
					});
					audio.addEventListener('ended', () => {
						this.#heard(this.current);
						if (this.current + 1 < this.total) void this.play(this.current + 1);
						else {
							// Its recording too, or Play would give the last part again as the first
							this.#load(0);
							this.progress = 0;
						}
					});
					this.#audio = audio;
					this.ready = true;
				})
				.catch(() => {});
		}
		return () => {
			gone = true;
			this.#audio?.pause();
			this.#audio = null;
		};
	}

	#load(index: number) {
		if (!this.#audio) return;
		this.current = index;
		this.#audio.src = this.#sounds()[index];
		this.#audio.playbackRate = this.speed;
	}

	async play(index = this.current) {
		const audio = this.#audio;
		if (!audio) return;
		if (index !== this.current || !audio.src) this.#load(index);
		// Stopped, not turned down as under a single word: a text lasts for minutes
		if (this.#radio.on) this.#radio.stop();
		takeTurn(this.#hush);
		try {
			await audio.play();
		} catch (error) {
			this.playing = false;
			// AbortError: another part was pressed, or a pause, before this one had begun
			if ((error as Error).name === 'AbortError') return;
			// With the address gone, the next press asks for the recording again
			audio.removeAttribute('src');
			this.#toaster.addToast({ data: { title: messagesFor(this.#settings.lang).read.noSound } });
		}
	}

	/** Play or pause: the part it is at, or the one whose button was pressed. */
	toggle(index = this.current) {
		if (this.playing && index === this.current) this.#audio?.pause();
		else void this.play(index);
	}

	isPlaying(index: number): boolean {
		return this.playing && this.current === index;
	}

	nextSpeed() {
		this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length];
		if (this.#audio) this.#audio.playbackRate = this.speed;
	}
}
