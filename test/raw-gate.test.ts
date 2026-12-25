// Imports internals because a gap in a raw gate's character class only shows as
// results that quietly go missing.
import { describe, expect, it } from "vite-plus/test";
import { buildWordStartRawGate } from "../src/gates";
import { normaliseText } from "../src/normalise";

const LETTERS_AND_DIGITS = "abcdefghijklmnopqrstuvwxyz0123456789";

const isLoneSurrogate = (unit: number): boolean => unit >= 0xd800 && unit <= 0xdfff;

const charactersFoldedTo = new Map<string, string[]>();
for (let unit = 0x20; unit <= 0xffff; unit++) {
	if (isLoneSurrogate(unit)) continue;
	const char = String.fromCharCode(unit);
	const folded = normaliseText(char);
	charactersFoldedTo.set(folded, [...(charactersFoldedTo.get(folded) ?? []), char]);
}

describe("a raw gate accepts exactly the characters that fold to its letter", () => {
	it.each([...LETTERS_AND_DIGITS])("%s", (letter) => {
		const gate = buildWordStartRawGate(letter) as RegExp;
		const accepted: string[] = [];
		for (let unit = 0x20; unit <= 0xffff; unit++) {
			const char = String.fromCharCode(unit);
			if (gate.test(char)) accepted.push(char);
		}
		expect(accepted).toEqual(charactersFoldedTo.get(letter));
	});

	it("there is no gate for a letter outside ASCII", () => {
		expect(buildWordStartRawGate("д")).toBeNull();
	});
});
