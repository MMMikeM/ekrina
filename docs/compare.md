# How it compares

Pick Ekrina, unless one of the cases below is yours.
It tops the quality scorecard on all three benchmark corpora, answers nothing it shouldn't, and runs its session <!-- bench:{{ inWords(div(n("scorecard-native", "fast-fuzzy", "session ms"), n("scorecard-native", "Ekrina", "session ms"))) }} -->eleven<!-- bench:end --> times faster than fast-fuzzy and <!-- bench:{{ inWords(div(n("scorecard-native", "Fuse.js (tuned)", "session ms"), n("scorecard-native", "Ekrina", "session ms"))) }} -->twenty-one<!-- bench:end --> times faster than Fuse.js (tuned), the two libraries closest to it on quality.<!-- bench:{{ assert(gt(lowest("scorecard-en+scorecard-native+scorecard-emoji", "Ekrina", "MRR"), highest("scorecard-en+scorecard-native+scorecard-emoji", "fast-fuzzy+Fuse.js (tuned)+uFuzzy (all opts)+fuzzysort+@nozbe/microfuzz+match-sorter+fuzzy", "MRR")), "Ekrina tops the scorecard on all three corpora") }} --><!-- bench:end --><!-- bench:{{ assert(gt(lowest("scorecard-en+scorecard-native+scorecard-emoji", "fast-fuzzy+Fuse.js (tuned)", "MRR"), highest("scorecard-en+scorecard-native+scorecard-emoji", "uFuzzy (all opts)+fuzzysort+@nozbe/microfuzz+match-sorter+fuzzy", "MRR")), "fast-fuzzy and Fuse.js (tuned) are the closest to Ekrina on quality") }} --><!-- bench:end --><!-- bench:{{ assert(lt(highest("scorecard-en+scorecard-native+scorecard-emoji", "Ekrina", "Junk"), 0.5), "Ekrina answers no query it should not") }} --><!-- bench:end -->
At <!-- bench:ekrina-size-standing -->~8.2 kB gzip it is the third-largest of the eight, and only Fuse.js, at ~9.6 kB, and fast-fuzzy, at ~11.1 kB, are larger<!-- bench:end -->.
Most of its growth since 1.x is the correction code, which is also where the quality lead comes from ([CHANGELOG](../CHANGELOG.md)).
Pick something else when:

- **A tight bundle budget:** @nozbe/microfuzz is ~<!-- bench:{{ cell("compare", "@nozbe/microfuzz", "Gzip kB") }} -->1.7<!-- bench:end --> kB, at <!-- bench:{{ cell("compare", "@nozbe/microfuzz", "MRR") }} -->0.41<!-- bench:end --> MRR and with no typo tolerance.
- **Query time matters more than quality:** fuzzysort answers in <!-- bench:{{ cell("compare", "fuzzysort", "ms") }} -->0.25<!-- bench:end --> ms against Ekrina's <!-- bench:{{ cell("compare", "Ekrina", "ms") }} -->0.29<!-- bench:end --> at 10k, at <!-- bench:{{ cell("compare", "fuzzysort", "MRR") }} -->0.46<!-- bench:end --> MRR.<!-- bench:{{ assert(lt(n("compare", "fuzzysort", "ms"), n("compare", "Ekrina", "ms")), "fuzzysort is faster per query than Ekrina") }} --><!-- bench:end -->
- **Typos run past two edits:** Fuse.js and fast-fuzzy score any edit distance, so they can still find an item three or more edits away, while answering <!-- bench:{{ cell("compare", "Fuse.js (tuned)", "Junk") }} -->47%<!-- bench:end --> and <!-- bench:{{ cell("compare", "fast-fuzzy", "Junk") }} -->24%<!-- bench:end --> of the queries that have no right answer.
- **Results that match only some of the query's words:** Ekrina returns an item only when every word of the query matches it, so `red car` finds nothing in a list of "Red Bike" and "Blue Car", where fast-fuzzy returns Blue Car.
  fast-fuzzy is <!-- bench:{{ times(div(raw("gzipBytes", "fast-fuzzy"), raw("gzipBytes", "ekrina")), 1) }} -->1.4×<!-- bench:end --> the bundle with ~<!-- bench:{{ fixed(n("compare", "fast-fuzzy", "ms"), 1) }} -->4.4<!-- bench:end --> ms queries; with Ekrina, search each word on its own and merge the results.

[The recommendation](./benchmarks.md#the-recommendation) has the figures behind this, library by library.

## The table

Each library at its best-scoring configuration, native corpus at 10k items, measured November 2026 (the versions are the devDependencies in [`bench/package.json`](../bench/package.json), as the lockfile resolves them).
That configuration is chosen by these same benchmarks, so every row is the library tuned to the tests it is ranked on; uFuzzy's defaults score <!-- bench:{{ cell("library-ufuzzy-scorecard-native", "uFuzzy", "MRR") }} -->0.21<!-- bench:end --> and Fuse.js's <!-- bench:{{ cell("library-fuse-scorecard-native", "Fuse.js", "MRR") }} -->0.72<!-- bench:end --> ([how each was configured](./benchmarks/method.md#configurations)):

<!-- bench:compare -->
| Library           |  MRR |    ms | Gzip kB | Junk | Typos     | Tiers | Ranges  | Deps |
|-------------------|-----:|------:|--------:|-----:|-----------|:-----:|:-------:|-----:|
| **Ekrina**        | 0.91 |  0.29 |     8.2 |   0% | ≤ 2 edits |  yes  |   yes   |    0 |
| fast-fuzzy        | 0.81 |  4.39 |    11.1 |  24% | any       |  no   | partial |    1 |
| Fuse.js (tuned)   | 0.76 | 11.04 |     9.6 |  47% | any       |  no   | opt-in  |    0 |
| uFuzzy (all opts) | 0.66 |  0.64 |     4.3 |   0% | ≤ 1 edit  |  no   |   yes   |    0 |
| fuzzysort         | 0.46 |  0.25 |     3.7 |   7% | none      |  no   |   yes   |    0 |
| @nozbe/microfuzz  | 0.41 |  1.36 |     1.7 |   7% | none      |  no   |   yes   |    0 |
| match-sorter      | 0.39 |  2.12 |     3.6 |   7% | none      |  yes  |   no    |    2 |
| fuzzy             | 0.30 |  1.51 |     0.8 |   7% | none      |  no   | partial |    0 |
<!-- bench:end -->

The corpora are 100,000 real Wikidata names, under their English labels and under their native ones, plus an emoji picker's labels and tags ([the corpora](./benchmarks/method.md#the-corpora-and-the-query-families)).
The ranking is the same on all three, with Ekrina at <!-- bench:{{ span(lowest("scorecard-en+scorecard-native+scorecard-emoji", "Ekrina", "MRR"), highest("scorecard-en+scorecard-native+scorecard-emoji", "Ekrina", "MRR"), 2) }} -->0.91–0.92<!-- bench:end -->.<!-- bench:{{ assert(sameOrder("MRR", "scorecard-en", "scorecard-native", "scorecard-emoji"), "the MRR ranking is the same on all three corpora") }} --><!-- bench:end -->

- **MRR** is the mean reciprocal rank of the first right answer: in first place it scores 1/1, in second 1/2, and so on, down to 0 below tenth place.
  It is averaged over 33 query families of ten queries each (330 different queries in total), weighted by group before anything was measured ([how](./benchmarks/method.md#the-corpora-and-the-query-families)).
- **ms** is the average time of 24 different queries in one fresh process, after a single warm-up query that takes each library's one-time setup.
  The warm-up matches literally, so Ekrina builds its index during the first of the 24 that needs it, and that build time is part of the average.
- **Gzip kB** is `esbuild --bundle --minify` tree-shaken to each library's primary API and gzipped by Node's zlib, rounded to a tenth; the size badge on the README measures the whole published package instead.
- **Junk** is the share of queries with no right answer in the list that the library answers anyway.
- **Typos** is how many mistakes a query can hold and still match; _any_ means any number, scored by the library, and _none_ means a typo breaks the match.
- **Tiers** and **Ranges** say whether a result carries a match category and the characters to highlight; _partial_ is one span for fast-fuzzy and a marked-up string for fuzzy, and _opt-in_ needs a setting.

Each query is one that at most three items could answer, and any item it could have meant counts as right.
With 330 queries per corpus, a gap of a few hundredths between two libraries is not a firm result, and the gaps at the top of the table are tenths.<!-- bench:{{ assert(gt(sub(n("compare", "Ekrina", "MRR"), n("compare", "fast-fuzzy", "MRR")), 0.05), "Ekrina leads the next library by more than a few hundredths") }} --><!-- bench:end -->
The full matrix, every feature cell verified against the library's current source, is in [the benchmarks](./benchmarks.md#libraries).

Ekrina is the only one of the eight that returns both a categorical `tier` and the `ranges` to highlight.
microfuzz and fuzzysort also fold diacritics, match multi-word queries and take per-field config by default, and match-sorter returns tiers without ranges.
It is built for matching in-memory lists on the client, and the cold-process numbers hold up for server-side work too.

Ekrina answers in a few milliseconds over lists of up to 100,000 items.
A 24-query session over 100,000 items averages ~<!-- bench:{{ span(min(n("batch-en", "Ekrina", "per query"), n("batch-native", "Ekrina", "per query")), max(n("batch-en", "Ekrina", "per query"), n("batch-native", "Ekrina", "per query")), 1, " ms") }} -->1.5–1.9 ms<!-- bench:end --> per query, and ~<!-- bench:{{ span(min(n("scorecard-en", "Ekrina", "per query"), n("scorecard-native", "Ekrina", "per query")), max(n("scorecard-en", "Ekrina", "per query"), n("scorecard-native", "Ekrina", "per query")), 1, " ms") }} -->0.3 ms<!-- bench:end --> over 10,000, and `fuzzyMatch` over a 16,000-character document takes <!-- bench:{{ fixed(n("longtext", "16384", "miss ms"), 2) }} -->0.34<!-- bench:end --> ms.

## One cold search

The chart below plots accuracy on the native 10k corpus against one whole cold search, the constructor plus the first answer, which is the least flattering way to measure Ekrina, since a library with no constructor does no work up front.
On query time alone ([the per-query chart](./benchmarks.md?pareto=per-query#scorecard)), fuzzysort joins Ekrina on the frontier, at <!-- bench:{{ cell("compare", "fuzzysort", "MRR") }} -->0.46<!-- bench:end --> MRR.<!-- bench:{{ assert(lt(n("scorecard-native", "fuzzysort", "per query"), n("scorecard-native", "Ekrina (indexed)", "per query")), "fuzzysort is the fastest per query") }} --><!-- bench:end --><!-- bench:{{ assert(lt(highest("scorecard-native", "Ekrina+Ekrina (acronym)+Ekrina (indexed)", "per query"), lowest("scorecard-native", "fast-fuzzy+Fuse.js (tuned)+uFuzzy (all opts)+@nozbe/microfuzz+match-sorter+fuzzy", "per query")), "every Ekrina row is the next fastest per query") }} --><!-- bench:end -->

<!-- bench:pareto-total-picture -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./pareto-total-dark.svg">
  <img alt="Scatter plot of eight JavaScript fuzzy search libraries, each at its best-scoring configuration and Ekrina in three, comparing MRR (how highly each ranks the queried item) against total milliseconds for one cold search (index build plus the first, cold query), on a log scale, on the native 10k corpus over 33 query families. The Pareto frontier runs fuzzy (0.30 MRR at 1.89 ms) to Ekrina (acronym) (0.91 MRR at 3.28 ms). Fuzzy, a no-index substring scan, is the fastest cold one-shot; every other configuration, including Fuse.js and fuzzysort, is dominated." src="./pareto-total-light.svg">
</picture>
<!-- bench:end -->
