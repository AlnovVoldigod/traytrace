# TrayTrace design notes

One page, one job: show which dish the lab should test first, and why. All styles are in `index.html`.

## What the design rests on

No user has been interviewed or observed yet. These choices come from published guidance and reports.

| What we read | What the page does |
|---|---|
| [WHO](https://iris.who.int/server/api/core/bitstreams/483944c8-6a60-4d58-ab2a-92eb957a21d9/content) says to interview the whole group, ill or not | The first sentence says so, and the table shows both groups side by side |
| [FHI (Norway)](https://www.fhi.no/globalassets/dokumenterfiler/rapporter/2018/guidelines-for-investigation-of-outbreaks-of-food--and-waterborne-diseases.pdf) warns that many well people think they should not reply | The steps for collecting answers ask for them |
| [ECDC](https://www.ecdc.europa.eu/sites/default/files/documents/food-and-water-borne-diseases-outbreak-investigation-questionnaire-guidance-2016_EN.pdf) says "don't know" is a necessary answer | It is accepted, left out of the counts for that dish, and drawn as a dash |
| The [Wonogiri report](https://jurnal2.globalhealthsciencegroup.com/index.php/PICNHS/article/download/1632/1032/8823) used an online form and had no comparison group | The page reads a normal form export instead of replacing the form |

## Idea

The answers are the design. Investigators work from a line list: one line per person, with what they ate and whether they fell ill. TrayTrace turns that list on its side. Every column is a person, every row is a dish, and a filled cell means they ate it. Ill people stand on the left, well people on the right. The dish to test is the row that is nearly full on the left and mostly empty on the right.

The green stripes come from the striped paper that computer listings were printed on. They also help the eye follow a long row. The yellow is a highlighter: it marks only the dishes to test, and errors.

Two earlier versions were dropped. One drew a steel lunch tray with rounded wells, the other added a yellow banner and small human figures. Both looked like a product advert and pushed the answers down the page.

The first sentence of the verdict uses the numbers the strip shows: how many ill people and how many well people ate the dish. The percentages in the table answer a different question, how many of the eaters fell ill, so they come second.

## Tokens

| Token | Value | Use |
|---|---|---|
| `--ink`, `--ink-2` | `#14201a`, `#47564d` | Text and ill people, secondary text |
| `--well` | `#3f7d5b` | Well people |
| `--bar` | `#e2f0e1` | Every second row |
| `--mark` | `#ffe83d` | Dishes to test, errors |
| `--paper` | `#ffffff` | Page |
| `--name` | `13rem` | Left column, shared by the table and every section |

Type is Helvetica Neue, Helvetica or Arial, so it looks nearly the same on every computer. The verdict is the only large text. The page's security policy blocks web fonts.

## Components and states

| Component | States |
|---|---|
| Open your answers | Default, hover, focus. A file can also be dropped anywhere (dashed outline) |
| Example | Link, hover, focus, open (`aria-pressed`, bold without underline) |
| Verdict | One dish, several dishes, not enough evidence. Takes focus when a file or example is opened |
| Answers table | Choosing a dish moves the people who ate it to the front of their group, in every row |
| Dish row | Default, hover, focus, chosen (black bar on the left), test first (yellow and written), cannot be judged (written) |
| Cell | Ate it (filled), did not (empty), does not remember (dash) |
| Error | File name, what is wrong and what is expected. Takes focus |

Motion: people move for 700 ms after a choice. It is off with reduced motion and for files above 20,000 cells. In large files several people share a pixel, and a paler area means fewer of them ate the dish.

Layout: under 48rem the strip moves below the dish name and uses the full width. Printing keeps the verdict, the table and the source; the Oswego example fits one page.

## Accessibility check, 27 December 2026

Checked against WCAG 2.1 AA in Chromium, by script, keyboard and eye.

| Check | Result |
|---|---|
| Text contrast (4.5:1) | Lowest measured 7.8:1 |
| Well cells (3:1) | 4.9:1 on white, 4.1:1 on green, 3.9:1 on yellow |
| Colour alone | Never: ill and well people are in separate, labelled groups, and every row has its counts as text |
| Focus outline (3:1) | Lowest 5.3:1 |
| Keyboard | First 9 stops in reading order, each with a visible outline. Enter chooses a dish |
| Target size | Buttons, links in the header and dish rows at least 44 px |
| 640 px wide (as at 200% zoom) and 320 px | No sideways scrolling |
| Screen reader | The strips are hidden from it, the counts are table cells, and choosing a dish announces four counts. **Not tried with a real screen reader** |

Known gap: on phones the list of 38 outbreaks loses its table structure for screen readers. Each line carries a visible label instead.
