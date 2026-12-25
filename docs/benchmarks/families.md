# Match quality, by query family

Each library has its own definition of a match, so raw outputs aren't directly comparable.
Every family below is ten queries sampled from across the list with a fixed seed ([`bench/catalogue.ts`](../../bench/catalogue.ts)), each one that at most three items could answer, and each scored by the rank of its first relevant result.
A result is relevant when it holds what the query was typed for: every intended word as a word, in any order, for the phrases; the uncorrupted word for the typos and misspellings; the typed prefix for the half-typed words; the same initials for the acronyms.
Relevance is judged on the bench's own accent folding and word split, never on a library's.
So any item a person could have meant counts, and no library is credited for breaking a tie in favour of one particular item.
Ties that list order breaks are found by re-running each query over the reversed list, and a tie mixing relevant and irrelevant items scores its expected first-relevant rank.
Each cell is MRR@10 over the family's ten queries; the scorecard's MRR weights the group means ([The corpora and the query families](./method.md#the-corpora-and-the-query-families)).

**native corpus:**

<!-- bench:families-native -->
| Group         | Family                        | Ekrina | Ekrina (acronym) | fast-fuzzy | Fuse.js (tuned) | uFuzzy (all opts) | fuzzysort | @nozbe/microfuzz | match-sorter | fuzzy |
|---------------|-------------------------------|-------:|-----------------:|-----------:|----------------:|------------------:|----------:|-----------------:|-------------:|------:|
| typos         | neighbouring key              |   1.00 |             1.00 |       1.00 |            0.76 |              1.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | two neighbouring keys         |   0.97 |             0.97 |       1.00 |            0.87 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | random letter                 |   0.95 |             0.95 |       0.93 |            0.83 |              0.88 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | dropped letter                |   0.97 |             0.97 |       0.63 |            0.71 |              0.80 |      0.90 |             0.77 |         0.93 |  0.62 |
| typos         | two dropped letters           |   1.00 |             1.00 |       0.43 |            0.34 |              0.00 |      0.93 |             0.89 |         1.00 |  0.94 |
| typos         | inserted neighbouring key     |   1.00 |             1.00 |       1.00 |            0.92 |              1.00 |      0.10 |             0.05 |         0.10 |  0.10 |
| typos         | swapped neighbours            |   0.80 |             0.80 |       0.79 |            0.48 |              0.79 |      0.08 |             0.04 |         0.06 |  0.06 |
| typos         | stuck key                     |   1.00 |             1.00 |       1.00 |            0.66 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | first letter wrong            |   0.90 |             0.90 |       0.85 |            0.71 |              0.00 |      0.10 |             0.10 |         0.10 |  0.10 |
| typos         | typo in each of two words     |   1.00 |             1.00 |       1.00 |            1.00 |              1.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | typo then a half-typed word   |   1.00 |             1.00 |       1.00 |            1.00 |              1.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | two words joined, with a typo |   0.97 |             0.97 |       0.97 |            0.97 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| phonetic      | consonant spelt another way   |   1.00 |             1.00 |       0.93 |            0.78 |              0.65 |      0.10 |             0.10 |         0.10 |  0.10 |
| phonetic      | letter doubled or singled     |   0.92 |             0.92 |       0.82 |            0.80 |              1.00 |      0.20 |             0.20 |         0.20 |  0.20 |
| phonetic      | silent letters dropped        |   0.61 |             0.61 |       0.60 |            0.47 |              0.53 |      0.70 |             0.56 |         0.56 |  0.62 |
| phonetic      | vowel sound spelt another way |   0.95 |             0.95 |       0.95 |            0.57 |              0.95 |      0.00 |             0.00 |         0.00 |  0.00 |
| partial words | prefix of 3                   |   1.00 |             1.00 |       0.90 |            1.00 |              1.00 |      1.00 |             1.00 |         1.00 |  0.66 |
| partial words | prefix of 5                   |   1.00 |             1.00 |       1.00 |            0.95 |              1.00 |      1.00 |             1.00 |         1.00 |  0.99 |
| partial words | infix of 5                    |   1.00 |             1.00 |       1.00 |            0.93 |              1.00 |      1.00 |             1.00 |         1.00 |  1.00 |
| partial words | two words half typed          |   1.00 |             1.00 |       0.14 |            1.00 |              1.00 |      1.00 |             1.00 |         0.95 |  0.80 |
| partial words | a vowel dropped               |   0.97 |             0.97 |       0.71 |            0.70 |              0.71 |      0.87 |             0.87 |         1.00 |  0.88 |
| partial words | 2 vowels dropped              |   0.90 |             0.90 |       0.37 |            0.43 |              0.03 |      0.90 |             0.80 |         0.95 |  0.76 |
| query shape   | two words                     |   1.00 |             1.00 |       1.00 |            1.00 |              1.00 |      1.00 |             0.88 |         0.90 |  0.68 |
| query shape   | two words reversed            |   1.00 |             1.00 |       0.07 |            1.00 |              0.95 |      1.00 |             0.90 |         0.00 |  0.00 |
| query shape   | two words joined              |   1.00 |             1.00 |       1.00 |            0.90 |              0.00 |      1.00 |             1.00 |         1.00 |  0.90 |
| query shape   | an absent word added          |   0.00 |             0.00 |       0.80 |            0.00 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| noise         | space inside a word           |   1.00 |             1.00 |       0.91 |            1.00 |              0.90 |      1.00 |             0.00 |         0.00 |  0.00 |
| noise         | punctuation inside a word     |   1.00 |             1.00 |       0.95 |            0.83 |              1.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| noise         | accents stripped              |   1.00 |             1.00 |       0.62 |            0.88 |              0.90 |      0.85 |             0.96 |         0.90 |  0.10 |
| noise         | accents added                 |   1.00 |             1.00 |       0.93 |            1.00 |              1.00 |      1.00 |             0.96 |         1.00 |  0.00 |
| reported only | acronym                       |   0.37 |             0.90 |       0.00 |            0.00 |              0.00 |      0.50 |             0.44 |         0.70 |  0.15 |
| reported only | plural for a singular         |   1.00 |             1.00 |       1.00 |            0.88 |              1.00 |      0.20 |             0.20 |         0.20 |  0.20 |
| phonetic      | real misspelling              |   0.78 |             0.78 |       0.74 |            0.58 |              0.64 |      0.40 |             0.30 |         0.30 |  0.30 |
<!-- bench:end -->

**en corpus:**

<!-- bench:families-en -->
| Group         | Family                        | Ekrina | Ekrina (acronym) | fast-fuzzy | Fuse.js (tuned) | uFuzzy (all opts) | fuzzysort | @nozbe/microfuzz | match-sorter | fuzzy |
|---------------|-------------------------------|-------:|-----------------:|-----------:|----------------:|------------------:|----------:|-----------------:|-------------:|------:|
| typos         | neighbouring key              |   1.00 |             1.00 |       1.00 |            0.90 |              1.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | two neighbouring keys         |   1.00 |             1.00 |       1.00 |            0.95 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | random letter                 |   0.95 |             0.95 |       0.93 |            0.81 |              0.88 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | dropped letter                |   0.95 |             0.95 |       0.64 |            0.73 |              0.83 |      0.90 |             0.77 |         0.91 |  0.68 |
| typos         | two dropped letters           |   1.00 |             1.00 |       0.46 |            0.41 |              0.00 |      1.00 |             1.00 |         1.00 |  0.97 |
| typos         | inserted neighbouring key     |   1.00 |             1.00 |       1.00 |            0.85 |              1.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | swapped neighbours            |   0.79 |             0.79 |       0.78 |            0.48 |              0.78 |      0.07 |             0.04 |         0.04 |  0.05 |
| typos         | stuck key                     |   1.00 |             1.00 |       1.00 |            0.68 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | first letter wrong            |   0.95 |             0.95 |       0.90 |            0.80 |              0.00 |      0.10 |             0.10 |         0.10 |  0.10 |
| typos         | typo in each of two words     |   1.00 |             1.00 |       1.00 |            1.00 |              1.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | typo then a half-typed word   |   1.00 |             1.00 |       1.00 |            1.00 |              1.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | two words joined, with a typo |   0.97 |             0.97 |       0.97 |            0.97 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| phonetic      | consonant spelt another way   |   1.00 |             1.00 |       0.93 |            0.65 |              0.65 |      0.10 |             0.10 |         0.10 |  0.10 |
| phonetic      | letter doubled or singled     |   1.00 |             1.00 |       0.93 |            0.83 |              1.00 |      0.20 |             0.20 |         0.20 |  0.20 |
| phonetic      | silent letters dropped        |   0.60 |             0.60 |       0.53 |            0.48 |              0.58 |      0.66 |             0.54 |         0.51 |  0.58 |
| phonetic      | vowel sound spelt another way |   0.95 |             0.95 |       0.81 |            0.44 |              0.80 |      0.00 |             0.00 |         0.00 |  0.00 |
| partial words | prefix of 3                   |   1.00 |             1.00 |       0.90 |            1.00 |              1.00 |      1.00 |             1.00 |         1.00 |  0.57 |
| partial words | prefix of 5                   |   1.00 |             1.00 |       1.00 |            1.00 |              1.00 |      1.00 |             1.00 |         1.00 |  0.97 |
| partial words | infix of 5                    |   1.00 |             1.00 |       1.00 |            0.92 |              1.00 |      0.95 |             1.00 |         1.00 |  0.94 |
| partial words | two words half typed          |   1.00 |             1.00 |       0.14 |            1.00 |              1.00 |      1.00 |             1.00 |         0.95 |  0.85 |
| partial words | a vowel dropped               |   0.97 |             0.97 |       0.76 |            0.76 |              0.76 |      0.87 |             0.85 |         0.95 |  0.84 |
| partial words | 2 vowels dropped              |   0.93 |             0.93 |       0.28 |            0.35 |              0.02 |      0.93 |             0.80 |         0.93 |  0.81 |
| query shape   | two words                     |   1.00 |             1.00 |       1.00 |            1.00 |              1.00 |      1.00 |             0.88 |         0.90 |  0.68 |
| query shape   | two words reversed            |   1.00 |             1.00 |       0.07 |            1.00 |              1.00 |      1.00 |             0.90 |         0.00 |  0.00 |
| query shape   | two words joined              |   1.00 |             1.00 |       1.00 |            1.00 |              0.00 |      1.00 |             1.00 |         1.00 |  0.80 |
| query shape   | an absent word added          |   0.00 |             0.00 |       0.80 |            0.00 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| noise         | space inside a word           |   1.00 |             1.00 |       0.91 |            1.00 |              0.90 |      1.00 |             0.00 |         0.00 |  0.00 |
| noise         | punctuation inside a word     |   1.00 |             1.00 |       0.95 |            0.82 |              1.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| noise         | accents stripped              |   1.00 |             1.00 |       0.65 |            0.85 |              1.00 |      0.93 |             0.96 |         1.00 |  0.13 |
| noise         | accents added                 |   1.00 |             1.00 |       0.93 |            0.97 |              1.00 |      1.00 |             0.95 |         1.00 |  0.00 |
| reported only | acronym                       |   0.64 |             0.88 |       0.05 |            0.00 |              0.00 |      0.78 |             0.47 |         0.73 |  0.03 |
| reported only | plural for a singular         |   1.00 |             1.00 |       1.00 |            0.71 |              1.00 |      0.30 |             0.30 |         0.25 |  0.30 |
| phonetic      | real misspelling              |   0.78 |             0.78 |       0.57 |            0.57 |              0.58 |      0.33 |             0.20 |         0.17 |  0.15 |
<!-- bench:end -->

**emoji corpus:**

<!-- bench:families-emoji -->
| Group         | Family                        | Ekrina | Ekrina (acronym) | fast-fuzzy | Fuse.js (tuned) | uFuzzy (all opts) | fuzzysort | @nozbe/microfuzz | match-sorter | fuzzy |
|---------------|-------------------------------|-------:|-----------------:|-----------:|----------------:|------------------:|----------:|-----------------:|-------------:|------:|
| typos         | neighbouring key              |   1.00 |             1.00 |       1.00 |            0.76 |              1.00 |      0.20 |             0.13 |         0.15 |  0.14 |
| typos         | two neighbouring keys         |   1.00 |             1.00 |       1.00 |            0.58 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| typos         | random letter                 |   0.88 |             0.88 |       0.95 |            0.79 |              0.95 |      0.23 |             0.20 |         0.23 |  0.20 |
| typos         | dropped letter                |   1.00 |             1.00 |       0.75 |            0.46 |              0.52 |      0.80 |             0.78 |         0.92 |  0.66 |
| typos         | two dropped letters           |   1.00 |             1.00 |       0.74 |            0.49 |              0.00 |      0.83 |             0.68 |         0.82 |  0.69 |
| typos         | inserted neighbouring key     |   0.95 |             0.95 |       1.00 |            0.87 |              1.00 |      0.20 |             0.20 |         0.20 |  0.20 |
| typos         | swapped neighbours            |   1.00 |             1.00 |       1.00 |            0.44 |              1.00 |      0.38 |             0.29 |         0.24 |  0.38 |
| typos         | stuck key                     |   1.00 |             1.00 |       0.88 |            0.81 |              0.00 |      0.23 |             0.23 |         0.22 |  0.30 |
| typos         | first letter wrong            |   0.82 |             0.82 |       0.90 |            0.78 |              0.00 |      0.33 |             0.35 |         0.31 |  0.33 |
| typos         | typo in each of two words     |   1.00 |             1.00 |       1.00 |            1.00 |              1.00 |      0.05 |             0.00 |         0.00 |  0.00 |
| typos         | typo then a half-typed word   |   1.00 |             1.00 |       0.95 |            0.95 |              1.00 |      0.05 |             0.10 |         0.01 |  0.10 |
| typos         | two words joined, with a typo |   1.00 |             1.00 |       0.85 |            0.81 |              0.00 |      0.05 |             0.05 |         0.03 |  0.07 |
| phonetic      | consonant spelt another way   |   1.00 |             1.00 |       1.00 |            0.85 |              0.60 |      0.00 |             0.00 |         0.00 |  0.00 |
| phonetic      | letter doubled or singled     |   0.87 |             0.87 |       0.83 |            0.70 |              0.77 |      0.60 |             0.55 |         0.60 |  0.55 |
| phonetic      | silent letters dropped        |   0.60 |             0.60 |       0.56 |            0.27 |              0.50 |      0.50 |             0.60 |         0.60 |  0.50 |
| phonetic      | vowel sound spelt another way |   0.90 |             0.90 |       0.95 |            0.45 |              0.85 |      0.43 |             0.28 |         0.33 |  0.36 |
| partial words | prefix of 3                   |   1.00 |             1.00 |       0.65 |            0.67 |              1.00 |      0.95 |             1.00 |         1.00 |  0.61 |
| partial words | prefix of 5                   |   1.00 |             1.00 |       1.00 |            0.90 |              1.00 |      1.00 |             1.00 |         1.00 |  0.98 |
| partial words | infix of 5                    |   1.00 |             1.00 |       1.00 |            0.66 |              1.00 |      0.95 |             1.00 |         1.00 |  0.90 |
| partial words | two words half typed          |   1.00 |             1.00 |       0.13 |            0.95 |              1.00 |      1.00 |             1.00 |         0.90 |  0.91 |
| partial words | a vowel dropped               |   1.00 |             1.00 |       0.80 |            0.72 |              0.88 |      0.87 |             0.97 |         0.90 |  0.97 |
| partial words | 2 vowels dropped              |   0.95 |             0.95 |       0.49 |            0.50 |              0.10 |      0.90 |             0.77 |         0.82 |  0.75 |
| query shape   | two words                     |   1.00 |             1.00 |       1.00 |            1.00 |              1.00 |      1.00 |             1.00 |         1.00 |  1.00 |
| query shape   | two words reversed            |   1.00 |             1.00 |       0.23 |            1.00 |              0.92 |      1.00 |             0.70 |         0.12 |  0.10 |
| query shape   | two words joined              |   1.00 |             1.00 |       0.88 |            0.95 |              0.00 |      1.00 |             1.00 |         1.00 |  1.00 |
| query shape   | an absent word added          |   0.00 |             0.00 |       1.00 |            0.00 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| noise         | space inside a word           |   1.00 |             1.00 |       1.00 |            1.00 |              1.00 |      1.00 |             0.10 |         0.10 |  0.10 |
| noise         | punctuation inside a word     |   1.00 |             1.00 |       1.00 |            1.00 |              1.00 |      0.10 |             0.10 |         0.10 |  0.10 |
| noise         | accents stripped              |   0.95 |             0.95 |       0.80 |            0.74 |              0.70 |      1.00 |             0.95 |         0.95 |  0.04 |
| noise         | accents added                 |   1.00 |             1.00 |       0.97 |            1.00 |              1.00 |      1.00 |             1.00 |         1.00 |  0.00 |
| reported only | acronym                       |   0.40 |             0.90 |       0.02 |            0.00 |              0.00 |      0.78 |             0.62 |         0.23 |  0.04 |
| reported only | plural for a singular         |   1.00 |             1.00 |       1.00 |            0.87 |              1.00 |      0.70 |             0.70 |         0.51 |  0.70 |
| phonetic      | real misspelling              |   0.90 |             0.90 |       0.70 |            0.60 |              0.68 |      0.22 |             0.23 |         0.12 |  0.23 |
<!-- bench:end -->

Queries nothing answers have no rank to score, so each cell is the share of that kind's twenty queries a library answered at all, where 0 is correct.

**native corpus:**

<!-- bench:refusals-native -->
| Query nothing answers                   | Ekrina | Ekrina (acronym) | fast-fuzzy | Fuse.js (tuned) | uFuzzy (all opts) | fuzzysort | @nozbe/microfuzz | match-sorter | fuzzy |
|-----------------------------------------|-------:|-----------------:|-----------:|----------------:|------------------:|----------:|-----------------:|-------------:|------:|
| a word 3 edits from every word          |   0.00 |             0.00 |       0.65 |            1.00 |              0.00 |      0.25 |             0.25 |         0.25 |  0.25 |
| a word 4 edits from every word          |   0.00 |             0.00 |       0.40 |            0.55 |              0.00 |      0.05 |             0.05 |         0.05 |  0.05 |
| a word 5 edits from every word          |   0.00 |             0.00 |       0.10 |            0.20 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| random letters, 4 edits from every word |   0.00 |             0.00 |       0.05 |            0.60 |              0.00 |      0.05 |             0.05 |         0.05 |  0.05 |
| two words, each 3 edits from every word |   0.00 |             0.00 |       0.00 |            0.00 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
<!-- bench:end -->

**en corpus:**

<!-- bench:refusals-en -->
| Query nothing answers                   | Ekrina | Ekrina (acronym) | fast-fuzzy | Fuse.js (tuned) | uFuzzy (all opts) | fuzzysort | @nozbe/microfuzz | match-sorter | fuzzy |
|-----------------------------------------|-------:|-----------------:|-----------:|----------------:|------------------:|----------:|-----------------:|-------------:|------:|
| a word 3 edits from every word          |   0.00 |             0.00 |       0.80 |            1.00 |              0.00 |      0.10 |             0.10 |         0.10 |  0.10 |
| a word 4 edits from every word          |   0.00 |             0.00 |       0.35 |            0.55 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| a word 5 edits from every word          |   0.00 |             0.00 |       0.10 |            0.10 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
| random letters, 4 edits from every word |   0.00 |             0.00 |       0.05 |            0.65 |              0.00 |      0.05 |             0.05 |         0.05 |  0.05 |
| two words, each 3 edits from every word |   0.00 |             0.00 |       0.00 |            0.00 |              0.00 |      0.00 |             0.00 |         0.00 |  0.00 |
<!-- bench:end -->

**emoji corpus:**

<!-- bench:refusals-emoji -->
| Query nothing answers                   | Ekrina | Ekrina (acronym) | fast-fuzzy | Fuse.js (tuned) | uFuzzy (all opts) | fuzzysort | @nozbe/microfuzz | match-sorter | fuzzy |
|-----------------------------------------|-------:|-----------------:|-----------:|----------------:|------------------:|----------:|-----------------:|-------------:|------:|
| a word 3 edits from every word          |   0.00 |             0.00 |       0.75 |            0.95 |              0.00 |      0.55 |             0.55 |         0.55 |  0.55 |
| a word 4 edits from every word          |   0.00 |             0.00 |       0.40 |            0.40 |              0.00 |      0.20 |             0.20 |         0.20 |  0.20 |
| a word 5 edits from every word          |   0.00 |             0.00 |       0.10 |            0.00 |              0.00 |      0.10 |             0.10 |         0.10 |  0.10 |
| random letters, 4 edits from every word |   0.00 |             0.00 |       0.00 |            0.30 |              0.00 |      0.35 |             0.35 |         0.35 |  0.35 |
| two words, each 3 edits from every word |   0.00 |             0.00 |       0.05 |            0.10 |              0.00 |      0.05 |             0.00 |         0.00 |  0.00 |
<!-- bench:end -->

Read across the family tables, Ekrina's lead comes from covering the typo families without giving up the phrase ones:

- **Typos and noise**: Ekrina scores <!-- bench:{{ span(lowest("families-native+families-en+families-emoji", "typos+space inside a word+punctuation inside a word", "Ekrina"), highest("families-native+families-en+families-emoji", "typos+space inside a word+punctuation inside a word", "Ekrina"), 2) }} -->0.79–1.00<!-- bench:end --> on every typo family and on a space or punctuation inside a word, where fast-fuzzy scores <!-- bench:{{ span(lowest("families-native+families-en+families-emoji", "typos+space inside a word+punctuation inside a word", "fast-fuzzy"), highest("families-native+families-en+families-emoji", "typos+space inside a word+punctuation inside a word", "fast-fuzzy"), 2) }} -->0.43–1.00<!-- bench:end --> and Fuse.js (tuned) <!-- bench:{{ span(lowest("families-native+families-en+families-emoji", "typos+space inside a word+punctuation inside a word", "Fuse.js (tuned)"), highest("families-native+families-en+families-emoji", "typos+space inside a word+punctuation inside a word", "Fuse.js (tuned)"), 2) }} -->0.34–1.00<!-- bench:end -->.
- **Phrases in any order, half-typed or reversed**: Ekrina scores <!-- bench:{{ span(lowest("families-native+families-en+families-emoji", "two words+two words reversed+two words half typed", "Ekrina"), highest("families-native+families-en+families-emoji", "two words+two words reversed+two words half typed", "Ekrina"), 2) }} -->1.00<!-- bench:end --> on all of them, where fast-fuzzy scores <!-- bench:{{ span(lowest("families-native+families-en+families-emoji", "two words reversed", "fast-fuzzy"), highest("families-native+families-en+families-emoji", "two words reversed", "fast-fuzzy"), 2) }} -->0.07–0.23<!-- bench:end --> on reversed phrases and <!-- bench:{{ span(lowest("families-native+families-en+families-emoji", "two words half typed", "fast-fuzzy"), highest("families-native+families-en+families-emoji", "two words half typed", "fast-fuzzy"), 2) }} -->0.13–0.14<!-- bench:end --> on half-typed ones.
- **Refusal**: Ekrina answers none of the queries nothing answers, at any distance, on any corpus.<!-- bench:{{ assert(lt(highest("refusals-native+refusals-en+refusals-emoji", "a word 3 edits from every word+a word 4 edits from every word+a word 5 edits from every word+random letters, 4 edits from every word+two words, each 3 edits from every word", "Ekrina+Ekrina (acronym)+uFuzzy (all opts)"), 0.005), "Ekrina and uFuzzy (all opts) answer no query nothing answers") }} --><!-- bench:end -->

The families where Ekrina trails:

- **An absent word added**: <!-- bench:{{ highest("families-native+families-en+families-emoji", "an absent word added", "Ekrina") }} -->0<!-- bench:end -->, where fast-fuzzy scores <!-- bench:{{ span(lowest("families-native+families-en+families-emoji", "an absent word added", "fast-fuzzy"), highest("families-native+families-en+families-emoji", "an absent word added", "fast-fuzzy"), 2) }} -->0.80–1.00<!-- bench:end -->, since Ekrina requires every query word.
- **Silent letters dropped**: <!-- bench:{{ span(lowest("families-native+families-en", "silent letters dropped", "Ekrina"), highest("families-native+families-en", "silent letters dropped", "Ekrina"), 2) }} -->0.60–0.61<!-- bench:end -->, behind fuzzysort's <!-- bench:{{ span(lowest("families-native+families-en", "silent letters dropped", "fuzzysort"), highest("families-native+families-en", "silent letters dropped", "fuzzysort"), 2) }} -->0.66–0.70<!-- bench:end --> on the Wikidata corpora.<!-- bench:{{ assert(lt(highest("families-native+families-en", "silent letters dropped", "Ekrina"), lowest("families-native+families-en", "silent letters dropped", "fuzzysort")), "Ekrina trails fuzzysort on silent letters on both Wikidata corpora") }} --><!-- bench:end -->
- **A few typo and phonetic families on emoji** (random letter, inserted neighbouring key, first letter wrong, vowel sound spelt another way): <!-- bench:{{ span(lowest("families-emoji", "random letter+inserted neighbouring key+first letter wrong+vowel sound spelt another way", "Ekrina"), highest("families-emoji", "random letter+inserted neighbouring key+first letter wrong+vowel sound spelt another way", "Ekrina"), 2) }} -->0.82–0.95<!-- bench:end -->, where fast-fuzzy scores <!-- bench:{{ span(lowest("families-emoji", "random letter+inserted neighbouring key+first letter wrong+vowel sound spelt another way", "fast-fuzzy"), highest("families-emoji", "random letter+inserted neighbouring key+first letter wrong+vowel sound spelt another way", "fast-fuzzy"), 2) }} -->0.90–1.00<!-- bench:end -->.<!-- bench:{{ assert(lt(max(sub(lowest("families-emoji", "random letter", "Ekrina"), lowest("families-emoji", "random letter", "fast-fuzzy")), sub(lowest("families-emoji", "inserted neighbouring key", "Ekrina"), lowest("families-emoji", "inserted neighbouring key", "fast-fuzzy")), sub(lowest("families-emoji", "first letter wrong", "Ekrina"), lowest("families-emoji", "first letter wrong", "fast-fuzzy")), sub(lowest("families-emoji", "vowel sound spelt another way", "Ekrina"), lowest("families-emoji", "vowel sound spelt another way", "fast-fuzzy"))), 0), "Ekrina trails fast-fuzzy on each of these emoji families") }} --><!-- bench:end -->

## garbage (`qxzwkv`)

<!-- bench:probe-miss -->
| Library           | matches | cold ms | vs `hinton` |
|-------------------|--------:|--------:|------------:|
| Ekrina            |       0 |   2.854 |         59% |
| fast-fuzzy        |       0 |  13.080 |         82% |
| Fuse.js (tuned)   |       0 |  13.663 |         83% |
| uFuzzy (all opts) |       0 |   1.004 |         67% |
| fuzzysort         |       0 |   6.586 |         93% |
| @nozbe/microfuzz  |       0 |   2.870 |         83% |
| match-sorter      |       0 |   3.658 |         48% |
| fuzzy             |       0 |   1.739 |         87% |
<!-- bench:end -->

There is no rank column, since every library correctly returns nothing.
What separates them is how long that answer takes, shown against each library's own time for the short-word query `hinton` (one that does match), so the column reads as "what fraction of a real query does a miss take".
A six-character query that matches nothing is _rescuable_, so before returning nothing Ekrina builds the union and bigram masks and attempts the corrections of the query, the same rescue that scores <!-- bench:{{ span(lowest("families-native+families-en", "neighbouring key+random letter+inserted neighbouring key+swapped neighbours+first letter wrong", "Ekrina"), highest("families-native+families-en", "neighbouring key+random letter+inserted neighbouring key+swapped neighbours+first letter wrong", "Ekrina"), 2) }} -->0.79–1.00<!-- bench:end --> on the one-edit typo families above.
That is why its miss takes <!-- bench:{{ fixed(n("probe-miss", "Ekrina", "cold ms"), 1) }} -->2.9<!-- bench:end --> ms cold at 10k, where uFuzzy (all opts) and fuzzy, whose empty result covers only the query as typed, take <!-- bench:{{ span(min(n("probe-miss", "uFuzzy (all opts)", "cold ms"), n("probe-miss", "fuzzy", "cold ms")), max(n("probe-miss", "uFuzzy (all opts)", "cold ms"), n("probe-miss", "fuzzy", "cold ms")), 1) }} -->1.0–1.7<!-- bench:end --> ms.
The masks are built once per searcher.
A session's first query that needs them builds them and every later one reuses them, so the batch column includes that build once.
