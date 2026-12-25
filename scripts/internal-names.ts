// Minifiers shorten variables but never property names, since a property can be
// read by its string name at runtime. These are properties of internal records
// that no caller sees and nothing reads by string, so the build's minifier
// shortens them too (vite.config.ts), each to the letter given here. Only listed
// names are touched: a new public field stays as written, and a built-in
// method's name must never be listed.
//
// Names that never meet on one object share letters, since a gzipped bundle is
// smaller the fewer distinct letters it holds. The letters come from a search
// over the bundle's gzipped size, but any that pass
// scripts/check-internal-names.ts are correct.
export const INTERNAL_NAMES: Record<string, string> = {
	query: "d",
	normalisedQuery: "e",
	queryWords: "n",
	wordsLongestFirst: "i",
	queryMask: "t",
	presenceGate: "M",
	fuzzyGate: "l",
	lo: "e",
	hi: "l",
	needed: "d",
	counts: "e",
	spare: "t",
	admitsPairs: "l",
	wholeList: "n",
	besideLiteral: "i",
	prepare: "d",
	rawField: "m",
	normalisedField: "n",
	prepared: "e",
	acronymTier: "i",
	missingClasses: "l",
	normalised: "i",
	raw: "a",
	requiredMask: "n",
	queryText: "e",
	anchors: "l",
	variants: "n",
	fromVariant: "i",
	fromWindow: "m",
	unmatched: "e",
	holds: "n",
	matchWords: "i",
	word: "e",
	offset: "n",
	candidate: "e",
	edits: "l",
	selector: "d",
	demotion: "l",
	fieldName: "e",
};
