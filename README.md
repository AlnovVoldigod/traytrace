# TrayTrace

Which dish should the lab test first after a shared meal makes people ill?

At least [466 million children](https://publications.wfp.org/2024/state-of-school-feeding/chapters/) get school meals. When one of those meals makes people ill, asking only the ill can mislead: a dish that everybody ate looks as guilty as the dish that made them ill.

TrayTrace is one web page for the local health officer who has to choose. The school sends everyone who shared the meal, ill or well, a normal Google Form. The officer opens the CSV file in TrayTrace and gets one of three answers:

- one dish to test first
- several dishes to test, because the answers cannot separate them
- not enough evidence yet

It is a reason to test a dish. It is not proof.

## Why it matters

- **School outbreaks are large.** Schools had 6.1% of outbreaks but 22.3% of the people ill in the [EU in 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC13853413/) (outbreaks with strong evidence only), and 17.5% against 44.7% in [South Korea from 2018 to 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC12480352/). Both include kindergartens. Definitions differ, so these figures should not be added or ranked.
- **The food often stays unknown.** US investigators identified a food in [2,442 of 5,760 outbreaks](https://www.cdc.gov/mmwr/volumes/67/ss/ss6710a1.htm) (42%) from 2009 to 2015.
- **A comparison group goes with better results.** In [1,200 US outbreaks](https://doi.org/10.1093/cid/cis232) from 2003 to 2008, a food was identified in 47% of those investigated with a case-control or cohort study and in 14% of the others. This is an association, not proof that the comparison was the reason.
- **Some reports have nobody to compare.** In January 2026, 604 of 3,976 people fell ill after one batch of free school-programme meals in Wonogiri, Indonesia. The authors say they had [no comparison group](https://jurnal2.globalhealthsciencegroup.com/index.php/PICNHS/article/download/1632/1032/8823).

We found no worldwide count of illness caused by school meals.

## What already exists

The method is not new, and TrayTrace is not the first tool to use it. The closest we found:

| Tool | What the user needs |
|---|---|
| [Epi Info](https://www.cdc.gov/epiinfo/index.html), CDC | Installation. CDC ended development and support in September 2025; the desktop version still runs |
| [`CSTable`](https://search.r-project.org/CRAN/refmans/EpiStats/html/CSTable.html), R package EpiStats | R, and answers coded as 0 and 1 |
| [Excel table](https://foodsafetycoe.org/tool/11622/), New York State | Four counts typed in for each food |
| [OpenEpi](https://www.openepi.com/BriefDoc/About.htm) | Counts typed in |
| [A Japanese program from 1995](https://www.jstage.jst.go.jp/article/jsfm1994/12/3/12_3_173/_article/-char/en) | A PC of that time; we read only the abstract |

We did not find one that opens a form's CSV in a browser with nothing to install, and says in words when dishes cannot be separated or the evidence is too thin.

## Try it

**Live demo: <https://traytrace.vercel.app>**

Or open `index.html` in a browser. There is nothing to install. Three real outbreaks are built in. To try the upload, use `practice-answers.csv`: the real Oswego answers in the format Google Forms exports. In the table, each column is one person and each row is a dish; choose a dish to line people up by it. The page lists the steps for making the form.

```
node --test          # 11 tests
node benchmark.js    # accuracy on published outbreaks
```

## How it decides

For each dish, TrayTrace compares how many people fell ill among those who ate it and those who did not.

1. It calculates a one-sided Fisher exact test for each dish. A dish passes when p is below 0.05 divided by the number of dishes.
2. Dishes often travel together, such as rice and sauce. For every other dish with p below 0.05, TrayTrace compares people who gave the same answer about one dish and different answers about the other. It clears the other dish only if the top dish is still linked to illness and the other one is not.
3. It says when a dish cannot be judged because almost everyone, or almost no one, ate it.

Comparing people who ate a food with people who did not is standard outbreak practice, described by [CDC](https://www.cdc.gov/field-epi-manual/php/chapters/analyze-Interpret-data.html) and [WHO](https://iris.who.int/server/api/core/bitstreams/0174822c-ac59-4929-9568-c5443a5ac569/content). The exact cut-off is our own choice, not theirs.

## How often is it right?

We collected 89 published outbreaks with counts for each dish: 1,015 dishes, 10 of the outbreaks in Indonesia. The 38 in the first row below come from 18 countries. The engine and the scoring rule were written before we had seen any of these tables, and neither was changed afterwards. The commit history does not show that order.

| What backs the named dish | Same dish first | Not enough evidence | Another dish first | Total |
|---|---|---|---|---|
| Lab finding in the food or water | 25 | 8 | 5 | 38 |
| Lab finding in patients only | 24 | 9 | 3 | 36 |
| Statistics alone | 3 | 2 | 2 | 7 |
| Nothing: investigators named no dish | – | 5 | 3 | 8 |

The first row is the fairest one. In the other rows, investigators often chose the dish with the same kind of statistics, so agreement is partly expected.

Of the 38 outbreaks in the first row, 14 involved a school or college: 9 same dish first, 3 not enough evidence, 2 another dish first. In all 5 misses of the first row, the named dish came second. Asking only ill people, and picking the dish most of them ate, finds 14 of those 38, or 19 counting ties. We added this comparison and the last row of the table later.

If we leave out the cases marked WEAK, PARTIAL or WATERBORNE in `outbreaks.csv`, and one with unreliable counts (Gentan), the first row becomes 20, 5 and 4 of 29.

## What it cannot do

- The benchmark tests step 1 only, because printed tables do not show who ate which dishes together. We tried step 2 on three outbreaks with one row per person. It named one dish in Oswego (1940), kept three in Stegen (1998), and found too little evidence in Copenhagen (2006), where the lab later found *Salmonella* in the pasta salad.
- We found no published investigation of Indonesia's free school meals with counts for each dish, so TrayTrace has not been tested on one.
- No health officer has used it yet.
- One class is usually too few people. Combine every class served by the same kitchen.
- People forget, and rumours change what they remember.

## Privacy

The CSV file stays on the device. The page's security policy blocks it from sending data anywhere. The form steps ask for no names and no email addresses. The form provider, such as Google, still stores the answers until someone deletes them.

## Files

| File | Purpose |
|---|---|
| `index.html` | The page |
| `engine.js` | The statistics and the CSV reader |
| `examples.js` | Three real outbreaks |
| `evidence.js` | The 38 outbreaks listed on the page, written by `node benchmark.js --page` |
| `practice-answers.csv` | A file to try the upload with |
| `benchmark.js`, `benchmark/` | The accuracy check, with a source link for every outbreak |
| `engine.test.js` | Tests |
| `DESIGN.md` | Design choices, components and the accessibility check |

## Data and licences

- Oswego 1940: from the R package [epitools](https://cran.r-project.org/package=epitools) (GPL 2 or later).
- Stegen 1998 and Copenhagen 2006: [RECON learn](https://github.com/reconhub/learn) training files, slightly modified by their authors for teaching, CC BY-SA 3.0. We removed age, sex, class and symptoms.
- Thai sports day 1990 (only counts, in `benchmark/`): from the R package [epiDisplay](https://cran.r-project.org/package=epiDisplay) (GPL 2 or later). *Salmonella* Braenderup 2021: [Zenodo](https://zenodo.org/records/7333295), CC BY 4.0.
- `benchmark/`: all other counts are taken from the publications linked in `outbreaks.csv`. Its `notes` column lists misprints, derived counts and weak evidence. A script matched 634 rows with the original tables and we checked others by eye, but not every table.

## Use of AI

Claude Code wrote the code, collected the outbreak tables and drafted this README, directed by the team.
