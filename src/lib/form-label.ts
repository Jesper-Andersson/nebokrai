// What a form is, said in another language. The answer of /api/gloss has the
// labels ready made in English (groupMatched in forms.ts), because it is the
// same for every reader and kept for all of them:
//
//   nominative, accusative, vocative plural  ->  називний відмінок, знахідний відмінок, кличний відмінок, множина
//   1st person singular present              ->  1-ша особа, однина, теперішній час
//
// The names are whole terms, so they are set apart by commas, as groupMatched
// sets them when it is given the names itself. A file of its own because the
// browser extension puts it into every page, and forms.ts is large.

/** `label` with each of its tags as `name` says it. */
export function labelIn(label: string, name: (tag: string) => string): string {
	return label
		.replace('1st person', 'first-person')
		.replace('2nd person', 'second-person')
		.replace('3rd person', 'third-person')
		.split(/[\s,]+/)
		.filter(Boolean)
		// One form for two genders: masculine/neuter
		.map((part) => part.split('/').map(name).join('/'))
		.join(', ');
}
