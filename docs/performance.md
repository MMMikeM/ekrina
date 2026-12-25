# Performance design rationale

Why Ekrina is fast the way it is: the standing design decisions, the evidence that settled them, the alternatives rejected along the way, and the hazards any future change must respect.
Current numbers live in [benchmarks.md](./benchmarks.md) and regenerate with `pnpm vpr bench`; the sequence of changes lives in [CHANGELOG.md](../CHANGELOG.md) and git history.
The numbers quoted here are decision evidence, each taken from the run that settled its decision.
The relative ordering is the claim, and none of it is regenerated.

## No corpus index

This document started from one question, whether `createSearcher` should index its corpus.
It doesn't, and the reasoning is recorded because the pressure to index recurs whenever a trie-based library benchmarks well.

### Why fast-fuzzy looked fast

On an early combinatorial corpus (`ADJ × NOUN × SUFFIX`), fast-fuzzy benchmarked ~4× faster than Ekrina while doing typo-tolerant edit-distance matching.
The speed comes from the data structure.
It inserts every candidate into a trie, walks it with a threshold-pruned DFS, and extends two DP rows along trie edges, so shared prefixes are stored and scored once and most candidates are never scored at all.
That speed is entirely corpus-dependent, because the pruning only skips subtrees when candidates share prefixes.
On seeded natural-language faker data (product, company, person and place names) the same library fell to among the slowest in the set.

### Why a prefix trie fits Ekrina badly

A trie accelerates prefix and exact lookups, which are already Ekrina's fastest tiers (`startsWith`, `===`).
The slow tiers match mid-string and out of order: `boundary` and `contains` sit anywhere in the field, `multi-word` accepts any word order, and `fuzzy` is a subsequence chain scattered across the field.
A prefix trie helps none of them.
Worse, threshold pruning needs a single scalar cutoff, and Ekrina has none: the tier ladder returns every item that matches at any tier, ranked, so there is no "score below X, skip it" to prune on.

### What an index would have to be

If scale far beyond the target were ever a goal, the right structures are an inverted token index (turns the multi-word and boundary tiers into posting-list intersections), a trigram index (gates the fuzzy and contains tiers without visiting every item), or a suffix automaton for arbitrary-substring search (powerful but likely overkill).
They stay unbuilt:

- **Bundle size.** Ekrina is ~5.5 kB gzip; a real index could double that, directly against the "tiny" pitch.
- **The API model.** `fuzzyMatch` must stay stateless; that is the point of the primitive-first design, so any index is confined to `createSearcher`.
- **Build and memory.** Index construction and posting-list storage grow with the corpus, and only make sense when N is large.
- **Scope.** The scan-level design below carries the target use (command palettes, pickers, autocomplete over lists you already hold) and the published sizes without any of it; [benchmarks.md](./benchmarks.md) holds the standings.

Revisit only if Ekrina deliberately expands to corpora well past 100k.

## The scan architecture

The searcher is one honest O(N) scan behind a stack of rejections, and the stack is governed by a single invariant.

### Gates may only false-pass

Every pre-filter (the bitmask, the regex gates, the bigram gate, the survivor cache) exists to skip work.
A gate that rejects a field some tier would have matched is a correctness bug, not a tuning question.
`bench/funnel.test.ts` asserts the property per bench query, and `bench/searcher-parity.test.ts` asserts the searcher returns exactly what per-item `fuzzyMatch` accepts.

### Reject with an integer, then a subsequence test, then the ladder

Stage 0 is a 32-bit character-class mask per item (`charMask`); one integer AND rejects an item before any other test runs.
Bucketed classes (digits, non-ASCII) can only merge bits, so a collision weakens the filter, never inverts it.
Stage 1 is one test chosen by query type.
Multi-word queries get an order-independent presence regex, because the multi-word tier matches words in any order and a subsequence gate would falsely reject `"foo bar"` against `"bar … foo"` (pinned by `bench/correctness.test.ts`).
Single-word queries get a subsequence gate: with one word there is no ordering concern, and one in-order pass is both stricter and faster than the presence gate's k lookaheads.
For pure a–z queries the mask is already an exact distinct-character presence check, so the presence regex is skipped as redundant (`needsPresenceGate` in `prepareQuery`).

The single-word gate on normalised text is an `indexOf` scan rather than a regex, because constructing the regex took longer than running it.
In a fresh process a regex holding `[\p{L}\p{N}_]` took 0.165 ms to construct and 0.106 ms more on its first test, against 0.009 + 0.043 ms for `\w`, and a query compiled 2.4 gates on average (its own and its corrections'): 982 compiles over 400 distinct en@10k queries, against 156k tests.
Per test the scan matches the regex (70 vs 69 ns on `hinton`, 80 vs 74 on `ameri`, 57 vs 44 on `gensler`, over every en@100k mask survivor), with no verdict different, and it stays linear at any length, so it needs no long-text fallback.
The raw-text gates keep a regex, anchored on `(?<!\w)`: ASCII `\w` is a strict subset of the word characters, so the anchor admits a superset and still only false-passes.
On distinct queries at en@10k this took a query from 0.79 ms to 0.28.

The substitution rescue needs the mask relaxed by one character class, and that relaxation is slow because it widens the survivor set, which the scan's speed depends on keeping small.
A bigram gate re-tightens it.
A field missing exactly one class is only reachable by an edit at the query's sole character of that class, and every rescue-eligible tier is a contiguous occurrence, so every ASCII bigram of the query away from that position must appear in the field.
Bigram hashes collide by merging bits, so a collision can only false-pass.

### Preparation is lazy

`createSearcher` only allocates; a field is trimmed, normalised and masked the first time it survives a gate (`materialise` in `src/search.ts`), so the caches warm to the working set rather than the corpus.
Single-word gating runs on the caller's raw strings (`buildRawGate`), and `bench/raw-mask.test.ts` sweeps both bench corpora to pin that the raw scan never drops a mask bit against the eager equivalent.
The one structure that needs a whole-corpus pass (the union masks and bigram sets) is built by the first query that needs it: a multi-word query, one with a character the raw scan cannot fold, or one that reaches the relaxed scan; a session of single words that all match literally never builds it.
Construction is allocation, the first query that needs the masks carries the deferred pass, and the process-cold model in benchmarks.md measures exactly that split.

### Survivors carry across keystrokes

When a query extends the previous one (the typing case), only the previous survivors are rescanned.
This is sound only because the cache stores a gate-pass set: gates are monotone under query extension, since extending a query only adds requirements, while the match set is not (`"brown bread"` matches `borw` as a corrected `brow` and fails `bor`, which is too short to correct), so caching matches would be wrong.
Backspace and replacement queries fall back to a full scan.
A query that ran the relaxed rescue still seeds the cache with its literal survivors: the rescue scores items outside them but never adds to them.
`bench/session.test.ts` measures the effect keystroke by keystroke, each at its correct cache state.

### Corrections stop once ten literal hits exist

Every correction scores at least `TYPO_PENALTY` (2.1), above `SCORES.CONTAINS` (2), so once ten literal hits sit at or below `CONTAINS` no correction can reach a top-ten page.
The rescue is then skipped as provably invisible work.
The count is taken over the whole corpus before any correction is attempted, so whether an item is corrected cannot depend on its position in the list or on what the searcher was asked before; `test/search-history.test.ts` replays typing, backspacing and dead-end sessions against fresh searchers.

### Word membership is an `indexOf` scan

`wordStartOccurrence` finds an occurrence that starts a word with an `indexOf` walk, yielding membership and position in one pass, with no per-field `Set` living on the heap.
The downside is that for document-length fields (`strategy: "off"` body text) membership is O(field length) per query word where a Set was O(1).
It is bounded in practice (the mask rejects most items first, the scan stops at the first absent word, and the tier only runs for multi-word queries that missed every earlier tier) and unmeasured by the short-string bench corpora.
Revisit trigger: a long-field corpus probe showing the multi-word tier dominating query time; the fix is an opt-in per-field word index for long fields, not a return of the always-on Set.

## Decision evidence

The tables here justify constants and behaviour that look arbitrary in the source.
Each is quoted from the run that settled the decision; harnesses have changed since, so only the relative ordering carries over.

### Bounded chunk-start retries

`MAX_CHUNK_STARTS = 4` in `src/fuzzy.ts` is a correctness bound, not a speed knob.
Leftmost-greedy placement stranded chains whose first character also opens an earlier word: 307 missed assemblies and 131 suboptimal ones over the ascii corpus at chain level.
Retrying the first chunk from other admissible placements fixes that, but retrying from every placement broke the long-text guard, taking the junk rate from 0 to 45% at 16k characters.
The density floor is not scale-free.
It is a ratio, so a compact junk assembly clears it at any field length; what actually kept junk out of long text was the single greedy attempt stretching junk chains into sparse spans.
Junk matching is a multiple-comparisons problem, where every additional assembly attempted is another draw at a dense coincidence, so an unbounded search leaks more as fields grow.

| first-chunk attempts | missed | suboptimal | long-text junk hits |
| -------------------- | ------ | ---------- | ------------------- |
| 1 (previous)         | 307    | 131        | 0                   |
| 3                    | 0      | 31         | 0                   |
| **4**                | **0**  | **30**     | **0**               |
| 8                    | 0      | 30         | 4                   |
| ∞                    | 0      | 30         | 43                  |

Four attempts do as well as an unbounded search while staying clear of the leak; the residual 30 need full backtracking, which is exponential and is the thing that leaks.
Any future fuzziness work that widens what reaches the chain reopens the hazard, and the density floor will not catch it alone.
Re-run `bench/longtext.test.ts`, not just the unit tests.

### Corrections score above `CONTAINS`

The metric is rank, because match-set size barely matters next to where the queried item lands.
MRR of the intended item over the ascii corpus, before and after the one-edit rescues:

| probe         | before | after | note                           |
| ------------- | ------ | ----- | ------------------------------ |
| clean         | 1.000  | 1.000 |                                |
| prefix        | 0.977  | 0.977 |                                |
| infix         | 0.973  | 0.973 |                                |
| deletion      | 0.968  | 0.962 | was already matching, as fuzzy |
| insertion     | 0.004  | 0.998 |                                |
| transposition | 1.000  | 1.000 |                                |
| substitution  | 0.000  | 0.996 |                                |

The first version scored corrections at the inherited 0.9 penalty, above literal matches, and infix sank to 0.906, because other items' guesses displaced the item the user's text literally appears in.
Raising the penalty past `CONTAINS` fixed it with no loss anywhere.
A correction must never outrank a literal hit; `test/tier-constants.test.ts` pins the constants.

### Typo thresholds scale with the field

A constant minimum query length for the rescues has to pick one workload to fail: at a floor of 7 the long-text junk rate was 0 but short queries lost their insertion and substitution ranking (MRR 0.547 and 0.000); at 5 the ranking held (0.952 and 0.923) but long text junked 30 probes.
`minTypoQueryLength(fieldLength)` gets both by raising the floor as the field grows, for the same reason as the retry cap, since junk risk grows with field length.

### Short corrections are a fallback

`fuzzyMatch` used to correct four-character queries (a swap, `sfot`; a drop, `soth`) and phrases of short words (`bg oak`), but the searcher only ran its rescue pass from five characters, so it returned those corrections on a fresh searcher's first multi-word query and never again.
Teaching the searcher the four-character rescue was measured both ways it can be built, each interleaved against the searcher without it over the full Ekrina matrix, five rounds (base Ekrina, cold query, without → with):

| Build                            | mixed acronym @100k | mixed scatter-heavy @100k | mixed accent-stripped @10k |
| -------------------------------- | ------------------: | ------------------------: | -------------------------: |
| rescue pass over the union index |     5.74 → 20.32 ms |           4.97 → 18.93 ms |             2.10 → 4.42 ms |
| raw-text swap gate, no index     |     5.63 → 16.16 ms |           4.88 → 14.17 ms |             2.08 → 5.15 ms |

Neither build changed a single result, rank or tier on those probes.
Finding a four-character swap means testing every item that holds the query's letters, and the per-string regex time of that test is the whole slowdown.
So the matcher held to the searcher's floor instead, which is five characters for a single word and one five-character word for a phrase.

The 24 probes measured the effect of that floor by allowing every edit from four characters over 10k items (base Ekrina, five → four):

- the four-character typo probe goes from no match to rank 4 of 402 on mixed (`anxe`) and rank 2 of 38 on ascii (`daxe`);
- `rsaw` falls from rank 2 of 7 to 23rd of 34, `kepa` returns 74 items instead of 7, and `hget` 25 junk rows instead of none;
- `bench/longtext.test.ts` fails its zero-junk assertion.

Sorting the added corrections by edit showed where the damage came from.
A drop leaves three characters that most fields contain: `saw` and `raw` are 23 of `rsaw`'s 27 new rows.
A substitution in the middle of a word does the rest: `colt` corrected to the `cola` in "Nicolas" is the long-text failure.
The corrections that find `anxe` and `daxe` are substitutions at a word start.

So below five characters a correction is a fallback:

- it must start a word, at a tier from `exact` to `boundary`, or `multi-word` inside a phrase;
- it never drops a character;
- the searcher offers it only when no item matches the query as typed, so `rsaw` and `kepa`, which do, are never corrected.

MRR rises 0.82 → 0.83 on mixed and 0.77 → 0.79 on ascii, `rsaw` and `kepa` keep their ranks and sets, and the long-text test passes.
Rescored over the sampled query families that replaced single probes ([benchmarks/families.md](./benchmarks/families.md)), the four-character typo family goes from 0 to 0.59 on mixed and 0.79 on ascii, MRR 0.82 → 0.84 and 0.80 → 0.84, and no other family moves.
Only four-character queries that match nothing get slower (median first answer in a fresh process, nine rounds interleaved, five-character floor → fallback):

| Query                |             Cold | After `buildIndex()` |
| -------------------- | ---------------: | -------------------: |
| `anxe`, mixed @10k   |   2.19 → 8.18 ms |       0.67 → 4.49 ms |
| `zzzz`, mixed @100k  |  4.43 → 24.04 ms |       4.99 → 9.58 ms |
| `zzzzz`, mixed @100k | 20.96 → 21.35 ms |       7.56 → 8.23 ms |
| `rsaw`, mixed @100k  |   5.92 → 5.98 ms |       3.96 → 4.08 ms |

A four-character miss now takes as long as a five-character miss (`zzzzz`) already did, and a query that matches as typed takes as long as it did before.
`fuzzyMatch` sees one string, so it applies the fallback to that string alone and corrects whenever the string has no match as typed, where the searcher holds back while any other item matches.

### Sparse matches are scored by how much of the word they skip

The second pass scores a word typed sparsely inside a longer one at `CONTAINS + 0.05` plus a weight times the share of the longer word left untyped.
At a weight of 0.5 the reading ranked "constatn" on "Constantine" (2.19) and "diea" on "Daniela" (2.26) above the one-edit corrections that finish a word ("Constant Djakpa", 2.60), so on real misspellings the two-edit matcher scored 0.57 on en and 0.65 on native where the one-edit matcher it replaced scored 0.73.
Moving the base score instead traded the misspellings for the deletion families, which rely on the reading ranking high, and the headline did not move (−0.002 to +0.005 on every set).
The skip weight separates the two, since a dropped letter skips 10–25% of a word and the regressions 27–43%. Headline MRR, by weight:

| Set             |   0.5 |     1 |   1.5 |     2 |   2.5 |
| --------------- | ----: | ----: | ----: | ----: | ----: |
| en              | 0.899 | 0.899 | 0.906 | 0.906 | 0.908 |
| native          | 0.895 | 0.895 | 0.898 | 0.900 | 0.897 |
| emoji           | 0.901 | 0.901 | 0.904 | 0.906 | 0.905 |
| en held-out     | 0.858 | 0.858 | 0.862 | 0.862 | 0.857 |
| native held-out | 0.845 | 0.845 | 0.849 | 0.849 | 0.844 |

At 1.5 every set rises and no family on any set falls by 0.05 or more: real misspellings on en go 0.57 → 0.65, random letter 0.78–0.88 → 0.88–0.95, and first letter wrong 0.80 → 0.90.
From 2 the deletion families start to lose (two vowels dropped 1.00 → 0.95 held out, and up to 0.15 at 2.5), so the weight stops at 1.5.
The reading changes only order, never which items match, so the junk and long-text rates are unchanged.

### A held key is one edit

A two-edit correction needs eight letters, since below that a second edit reaches too many other words, so the second pass could not undo `twaaain` or `cleeean`: a key held down adds two letters to a five-letter word.
A run of three or more of one letter now counts as one edit, cut to two letters and corrected with the one edit left, once per word, when the cut word has five letters or more and nothing matches as typed.
The reading is gated on the cut form, since a gate on the letters as typed refuses `twaaaaaain` on "Twain"; a fuzz of 157,030 matches with runs of three to eight letters found no false reject.
Headline MRR, before → after:

| Set             | Before | After |
| --------------- | -----: | ----: |
| en              |  0.906 | 0.909 |
| native          |  0.898 | 0.904 |
| emoji           |  0.904 | 0.907 |
| en held-out     |  0.862 | 0.876 |
| native held-out |  0.849 | 0.863 |

Only the stuck-key family moved (0.50–0.90 → 0.98–1.00); the held-out draw uses the same generator as the published one, so it shows fresh queries, not other shapes of held key.
The junk probes stay at 0 of 100 on every corpus, the long-text rates are unchanged, and five interleaved rounds of the 10k session put the two builds level outside two load spikes, one on each build.

### Real misspellings: four-letter swaps and skipped letters

On real misspellings the two-edit matcher scored 0.65 on en and native against the one-edit matcher's 0.73, and the two queries behind the gap were both sparse readings: `constatn` read as "Constan**t**i**n**" (2.40) above the one-edit "Constant" (2.60), and `rela` as "Ra**f**a**ela**" above "Real".
Two changes close it and pass it.
A sparse reading adds 0.15 to its score for each letter it skips past the first, so a reading that needs several insertions falls below a correction that finishes a word, while one dropped letter keeps its place.
And a four-letter word with two neighbouring letters swapped is corrected wherever the fix starts a field word, even beside fuzzy chains: `tahn`, `htis`, `tehy` and `suop` all had a chain such as "Taha Hussein" matching as typed, which kept the one-edit rescue's short correction from running, and the fix's targets never pass the literal gates, so this reading alone scans the whole list.
A swap keeps every letter, which is why it is safe this short where a drop or a substitution was not ("Short corrections are a fallback").
Real-misspelling MRR, one-edit matcher → two-edit matcher before → after:

| Set             | One-edit | Before | After |
| --------------- | -------: | -----: | ----: |
| en              |     0.73 |   0.65 |  0.78 |
| native          |     0.73 |   0.65 |  0.78 |
| emoji           |     0.75 |   0.80 |  0.90 |
| en held-out     |     0.59 |   0.59 |  0.69 |
| native held-out |     0.50 |   0.50 |  0.60 |

The skip penalty was swept from 0 to 0.35: 0.15 gives the best mean headline (0.8952 → 0.8972), and from 0.25 two dropped vowels lose up to 0.13 held out for no further gain held out.
At 0.15 two dropped vowels fall to 0.90–0.95 held out, from 1.00.
Letting every query with only fuzzy chains read in full, rather than just the four-letter ones, scored the same and ran 8–30% slower, so only the swap reading reaches the whole list; three interleaved rounds put that build level with the one before it.
The junk probes stay at 0 of 100 on every corpus and the long-text rates are unchanged.

### A fuzzy chain enters a later word at its start

The fuzzy tier is the first relevant answer for 5–7% of the scored queries (22, 17 and 18 of 330 on en, native and emoji), nearly all of them two words typed as one (`pedroalonso`) and initials (`tfts`).
With fuzzy results dropped and every correction kept, headline MRR fell 0.9154 → 0.8981 (en), 0.9096 → 0.9014 (native) and 0.9131 → 0.9062 (emoji), the acronym family went to 0 on every corpus, and the median result set for a three-letter prefix shrank from 51 rows to 8 on en: the tier's MRR comes from a few families and carries a long tail of weak rows.
That tail is a chain stepping into a later word mid-word, `prow` across "mobile **p**hone with ar**row**"; the useful chains either start each piece at a word or stay inside one.

So a later piece in a new word must open that word, and a piece inside the current word keeps the old rule.
Removing those chains exposed a second fault they had been hiding: a short query's substitution rescue ran whenever nothing matched, so once `suop` lost its junk chain it read as "stop" (2.6) over the swap that reads "soup" (3.0), and `tahn` as "Taha" over "Than".
So a short query's substitution now runs after the second pass, and only when its swap and sparse readings find nothing too.

Both changes together, against the build before them (quality stage, every family):

|                             |              en |          native |           emoji |
| --------------------------- | --------------: | --------------: | --------------: |
| headline MRR                | 0.9154 → 0.9156 | 0.9096 → 0.9096 | 0.9131 → 0.9131 |
| acronym family (unweighted) |   0.635 → 0.635 |   0.369 → 0.369 |   0.351 → 0.401 |
| median rows, prefix of 3    |         51 → 41 |         44 → 34 |         40 → 34 |
| junk                        |         0% → 0% |         0% → 0% |         0% → 0% |

No family's MRR fell, long-text fuzzy junk halved (2.0% → 1.0% from 512 characters up, 200 absent words over the native corpus), and speed did not move (`ab.ts`, seven pairs at 100k: −2.1% to +1.1%).
Two variants that let a short query's substitution compete beside fuzzy chains were measured first and rejected: run whenever no literal match exists, they lose 0.003–0.010 MRR and run 13–17% slower per query; run only beside chains with a mid-word piece, they change nothing and fix nothing, since `prow`'s "**p**erson **row**ing boat" opens every piece at a word.

### What a dropped searcher leaves behind

Once a searcher was dropped and collected, `bench/memory.ts` still measured 0.41 MB retained on en and 0.70 MB on native, where every other library but fuzzysort left under 0.2 MB.
Heap snapshots taken before the searcher was built and after it was collected put about 0.3 MB of that on both corpora in V8's compiled state for Ekrina's own functions: bytecode, feedback vectors, optimised code and compiled regexes.
With V8's code flushing forced and its optimising tiers off, the same flow left 127 KB on en and 394 KB on native, and a trivial searcher in the same harness left about 20 KB.
That part lives as long as the module is loaded and grows with how much of the library a session runs, so no change to Ekrina's own state can free it.
The native excess was the cache of rare-character folds in `src/normalise.ts`.
The whole-list scan only needs each character's class, but it went through `foldChar`, which cached a fold string for every distinct rare character in the list, 3,451 of them on native.
Calling `computeFold` there instead took native from 0.70 to 0.44 MB, with no output changed.
Three other changes were measured and left out:

- a query cache per searcher, which freed about 32 KB and made 15 searchers answering the same keystrokes 1.5–2% slower;
- the class table split into pages allocated on demand, which freed 19–65 KB and made a cold one-shot 1.4–2.9% slower;
- a flattened unfold table, which freed 9–14 KB for about 18 B of bundle.

### The rescue runs as a stage

Both entry points used to hand-write the rescue's order around the readings, and the searcher's relaxed pass forgot every literal-pass match, then reran the literal tiers and the fuzzy chain on each survivor only to reach the rescue.
Now both run the literal pass, then `stages` in order: the early rescue, the readings, the late rescue.
Each stage corrects a field beside the match the literal pass left it, so a literal hit stands and a fuzzy chain competes with the correction, with byte-identical results over every corpus and query family.
Against the build before it, warm, ms per query at 100k:

| Query                 | Before | After |
| --------------------- | -----: | ----: |
| native two words      |   0.67 |  0.53 |
| no match, each corpus |   0.30 |  0.27 |
| substitution, indexed |   0.17 |  0.15 |

Twenty queries of five letters or more over 2,000 fields of 1,200 characters took 35–39% less.
Process-cold (`bench/run.ts`, four interleaved rounds of three processes per cell), the 105 cells summed level, and the first indexed substitution at 100k was 9–10% slower, about 0.2 ms.
Writing the rescue's letter-pair gate back into the searcher's loop would recover that, and was left out because it is the special case the stage removes.
`bench/memory.ts` read the same to 0.01 MB at every point, since a stage's candidates reuse the previous keystroke's survivor buffer.

Three shapes were measured on the way:

- One whole-list loop serving every stage kept each stage's gates live in its compiled body, and a query matching nothing took 0.30 → 0.45 ms; a loop per stage that only tests the letter budget, with the pair gate and the correction run over its candidates, brought it to 0.27.
- The rescue's one-edit budget was a bit test rather than the readings' counting loop: run through the loop, the relaxed pass measured 1.7% slower over the cold matrix and up to 15% on its rescue cells.
  Once the budget turned a field away on the number of classes it lacks before counting their units, the loop measured level with the bit test (five typo queries at 100k within 3% either way, indexed and not, and their sum within 1%), and the bit test was removed for 26 gzipped bytes.
- `fuzzyMatch` turns away a field lacking more letter classes than any stage can supply before preparing the stages, which every stage's budget implies anyway: without it, `fuzzyMatch` over a label list measured 13% slower than before the change, and with it 4%.

`literalTiers` finds the normalised query once and reuses its position for the prefix, boundary and contains tiers: long fields 6% faster, literal queries 2–3%, the cold matrix 0.6%.
Three other changes were measured and left out:

- a per-unit table for `isBoundaryAt`, 7× faster per call, which moved the cold matrix 0.3% and native typing not at all, for 64 KB held for the session;
- an ASCII compare in the long-field in-order scan in place of the unfold class lookup, within noise even on a searcher's first queries;
- skipping a field the readings reject for length before normalising it, within 1%.

### A mask survivor is gated on its normalised text

Once a searcher holds its masks, a query that cannot narrow from the last keystroke is gated on each mask survivor before it is scored, so the next keystroke rescans only what the gate admitted.
Gated with the raw-text regex the maskless scan uses, a warm query over a batch of 24 distinct queries took 20–42% longer at 10k and 4–14% longer at 100k than admitting every mask survivor ungated (`vpr bench --all --runs=3`, against the `results.json` before it), while the typing session in `bench/session.test.ts` took 17% less.
Normalising each mask survivor and testing it against the query's fuzzy gate keeps the narrower cache without the regex, at the cost of normalising survivors the gate then rejects.
Against the raw-text gate, a warm query then took 30–36% less at 10k and 14–17% less at 100k (`vpr bench --scope=native --runs=3` and `--scope=en-10k`), and the session took 5.1 ms against 4.7, still under the 5.7 ms of admitting every survivor (median of nine processes each).
The 100k searcher held 37 MB after the batch against 34 MB, since those rejected survivors stay normalised.

### Two edits leave one third of a word as typed

The two-edit reading measures edit distance against every word of a field, which makes it the slowest thing a misspelled query runs.
Cut the word into thirds and two edits can reach two of them at most, so a field holding none of the three is skipped after a few `includes` calls.
A swap across a cut breaks the thirds on both sides of it, so those two are also looked for joined up with the swap made.
Without that, `erognmoic` no longer finds "Ergonomic" (`test/readings.test.ts`).
Warm over 100k `en` items, `chocloaet` took 6.5 → 4.0 ms, `constnatinpole` 3.2 → 2.5, `philharmnoicc` 1.8 → 1.3 and `internatoinsl` 5.8 → 5.2, with the same results over 12,000 searches and 5,425 one- and two-edit misspellings.

### Bundle size

`bench/size.ts` went from 8,587 to 8,204 bytes, with the same results over 28,728 searches of both the source and the built package:

- The raw gates build each letter's character class from the table the raw scans already keep, and the second table that inverted the fold is gone.
  A pure-ASCII list never needed the scans' 64 KB table before and now builds it, which measured as 20–80 KB more memory.
- The rescue's pair gate is built with the readings' `queryPairs`, so it only asks for pairs of ASCII letters and digits.
- The fused scan ends a run of letters at a surrogate instead of folding it.
  It also stopped recording word-initial pairs, which were there for corrections that match as initials.
  The rescue only corrects to text the field holds, so those letters already sit side by side in it.
  Over 688,736 random searches of short-word lists, 10,063 corrections matched as initials and no result changed.
- Internal properties that never sit on the same object share a letter (`scripts/internal-names.ts`), and `scripts/check-internal-names.ts` fails the build when two on the same object would.

Just over half of the gzipped bundle is single characters DEFLATE found no repeat for, mostly one-letter names, which is why sharing letters helps.
A custom dictionary wouldn't, since the whole bundle fits in gzip's 32 KB window and any of it can already be pointed back at.
Warm and cold timings, each summed over its queries, came out level with the old build.

Measured and left out:

- dropping the raw-text gate for words, about 137 bytes, which made a first word over 100k items 3–7 ms slower;
- searching for the declaration order that gzips best, which takes 156 bytes off under esbuild and one under Terser;
- a Terser pass before publishing, which made the consumer's esbuild bundle 118 bytes larger.

## Benchmarking lessons

The live methodology is documented in [benchmarks/method.md](./benchmarks/method.md); these are the lessons that shaped it and constrain any future harness.

- The corpus drives the table. The fast-fuzzy flip above showed it, fastest-ish on a shared-prefix word grid and among the slowest on natural-language data. State the corpus, and prefer natural-language data unless prefix-clustering is what you mean to measure.
- Verify the matching, then time it. A speed table over unverified matchers compares different jobs. `bench/hits.test.ts` records every library's match count and the queried item's rank per query; it caught uFuzzy silently returning nothing on accent-stripped queries without `latinize`.
- Design the corpus property you mean to test. The en faker generators measured 0% diacritics (faker's French company names too), so diacritic density had to be constructed.
- Amortisation has to be measured. Lazy and cached designs move work rather than remove it; only process-cold measurement (fresh process per sample, [One measurement model](./benchmarks/method.md#one-measurement-model)) shows which call actually takes the time.
