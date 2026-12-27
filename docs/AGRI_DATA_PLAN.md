# Agri Data product plan

**Agri.bg · Code to grow · Stage 1**

Agri Data is a Bulgarian-language web atlas of official agricultural statistics. A reader should be able to answer **“Where is this crop grown, how much does each region produce, and where did those numbers come from?”** Farmers, journalists, students, businesses and institutions should be able to compare places without piecing together spreadsheets and PDFs.

This plan follows the Agri.bg brief *Agri_Data_Zadanie - code to grow.docx*, sections 01–04. It sets the current priorities for this repository. The [earlier marketplace plan](FARMERS_MARKETPLACE_PLAN_v0.3.md) remains a reference for [Farmers Marketplace](../mobile/ROADMAP.md), the later producer directory. The proposed release order below is a team planning choice. The brief gives a first example and a range of themes without requiring them all at launch.

## Current delivery status

All seven themes have initial datasets. Six annual themes cover 2019–2025 and farm structure covers 2020 and 2023. Year selection, regional comparison, CSV export, shared links and optional 2023 province orchard detail are implemented. The default is six regions. [Remaining work](REMAINING_WORK.md) includes physical-phone testing, mobile integration, historical change calculations, source and boundary validation, and deployment. The milestone table below retains the intended sequence.

## First working product

A reader opens **Зеленчуци → Домати → Производство → 2025**. The map shows the six statistical regions for that harvest. Darker green means more tonnes. A labelled legend explains the ranges. The table ranks the same regions and gives the national total. Selecting a region on the map or in the table reveals its value and share, with the same region highlighted in both places.

| NUTS 2 code | Статистически район | Производство (т) |
| --- | --- | ---: |
| BG31 | Северозападен | 3 714 |
| BG32 | Северен централен | 4 601 |
| BG33 | Североизточен | 3 517 |
| BG34 | Югоизточен | 12 786 |
| BG41 | Югозападен | 23 459 |
| BG42 | Южен централен | 57 158 |
| | **Общо за България** | **105 235** |

**Acceptance example.** Selecting Южен централен shows **57 158 т** and **54,3% от производството в България** (57 158 ÷ 105 235, rounded to one decimal percent). The number covers Пловдив, Пазарджик, Смолян, Хасково and Кърджали together. No individual province can inherit it. The source link opens [МЗХ bulletin № 468, table 3, page 3](https://www.mzh.government.bg/media/filer_public/2026/03/31/ra468_publicationvegetables2025.pdf), published 31 March 2026 for harvest year 2025.

## How readers navigate

**Use one page per theme with a shared map, table and data model.** This matches the brief's preference and the existing vegetables prototype.

| Decision | A · Thematic pages | B · One map with all filters |
| --- | --- | --- |
| Clarity | A crop page can offer yield, a livestock page can offer animal counts. Each has a link an editor can share. | Fast switching between sectors, but changing sector can invalidate the crop, unit and selected measure. |
| Maintenance | Share rendering, formatting, validation and source details. Each theme supplies its labels and valid combinations. | One route, with more conditional logic to reset filters, preserve links and explain unavailable combinations. |
| Phones | Choose a theme first. Keep only the relevant controls above the map. | More controls compete with the map. A filter drawer hides part of the current selection. |

Start at `/agri-data`. On a theme page choose crop or species, indicator and reference year. Show a geographic level selector only where the data supports a choice. Default to the most detailed published level. Keep fixed years and levels visible. Preserve crop and indicator in links such as `/agri-data/zelenchuci?kultura=tomatoes&pokazatel=production`. Include year and level in shared links when more are available so a future update cannot silently change an article's meaning.

Place the map above the table on phones and beside it on wider screens. Use Bulgarian labels, readable Cyrillic, a single ordered scale, visible units and a separate missing-data key. The table must let a keyboard or touch user compare every territory without relying on colour, hover or precise map taps. Use the Agri.bg web styling already in the prototype. The dark home page and intro are design choices still open to review.

## Delivery order

| Milestone | Work | Evidence of completion |
| --- | --- | --- |
| 1. Validate vegetables | Review the [existing prototype in PR #3](https://github.com/plmn-gp/farmers-marketplace/pull/3). It covers nine vegetable groups, three indicators and one year. Check the example above before extending it. | Map, legend, ranking, totals and source agree. A shared link reopens the selection. Test on a phone, desktop and keyboard. Record any unexplained difference with the original table. |
| 2. Repeat the import | Add a second theme using the same components. Fruit from № 469 is a suggested next case because it can exercise the crop measures again. Check available detail first. | A second source can be traced from a displayed value to its original cell. Only supported filters appear. The vegetables tests still pass. |
| 3. Compare years and places | Add a comparable historical series, geography selection where available and changes over time. | Two territories can be compared on the same basis. A change shows the two years and units. Incompatible series show a warning and no calculated change. |
| 4. Extend coverage and publish | Prioritise the remaining themes with Agri.bg. Agree on the public URL, responsibility for updates and how readers report corrections. | For each live theme, record the source edition, coverage, status and last import. Check attribution and links. Unavailable themes are clearly marked. |

The first release can focus on milestone 1. Before expanding, agree with Agri.bg which readers and datasets the next release should serve. The [architecture notes](ARCHITECTURE.md) describe what exists and how to add data.

## Source and coverage register

Start with the Ministry of Agriculture and Food (МЗХ) tables linked in the brief. Prefer Excel when available. Retain the original workbook or bulletin and record its specific table, sheet or page. The following are source leads from the brief. The atlas includes initial data for all seven themes. See [source coverage](DATA_SOURCES.md) for the editions actually imported.

| Theme | Candidate source | What the reader can compare when published |
| --- | --- | --- |
| Зеленчуци | [МЗХ crop publications](https://www.mzh.government.bg/bg/statistika-i-analizi/izsledvane-rastenievadstvo/danni/), № 468 | Tomatoes, peppers, cucumbers, potatoes and other groups by production, area and average yield |
| Овощарство | МЗХ № 469 | Apples, cherries, plums, peaches and walnuts |
| Лозарство | МЗХ № 470 | Vineyard area and grape production, keeping wine measures separate |
| Полски култури | МЗХ № 476 | Wheat, maize, sunflower, barley and rapeseed |
| Животновъдство | [МЗХ livestock releases](https://www.mzh.government.bg/bg/statistika-i-analizi/izsledvane-zhivotnovdstvo/danni/) and [Eurostat ef_lsk_main](https://ec.europa.eu/eurostat/databrowser/view/ef_lsk_main/default/table?lang=en) | Buffalo, cattle, sheep, goats, pigs and poultry. Distinguish animals from holdings. |
| Пчеларство | МЗХ livestock and beekeeping releases | Bee colonies, holdings and honey production as separate measures |
| Структура на стопанствата | [МЗХ IFS2023](https://www.mzh.government.bg/bg/statistika-i-analizi/izsledvane-strukturata-zemedelskite-stopanstva/danni/) and [Eurostat ef_m_farmleg](https://ec.europa.eu/eurostat/databrowser/view/ef_m_farmleg/default/table?lang=en) | Holdings, specialisation, size, land use and irrigation. Give organic production its own theme only where published data allows. |

- **Reference years.** The four crop bulletins above cover 2025 and were published in 2026. IFS2023 describes 2023 even where tables were released in 2025 or 2026. Monitor [Агростатистика](https://agrostat.bg/ISASPublic/) for published IFS2026 results. A questionnaire or collection deadline is insufficient.
- **History.** The brief lists [МЗХ historical workbooks](https://www.mzh.government.bg/bg/statistika-i-analizi/istoricheski-danni/) for vegetables and vines from 2001 to 2025, fruit from 2002 to 2025 and field crops from 2000 to 2024. Check regional coverage and definitions for each series before offering comparisons. Consider the [Eurostat API](https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-introduction) after validating manual imports.
- **Geography.** Use [НСИ spatial data](https://nrnm.nsi.bg/spatial-data-files) for versioned statistical regions, provinces and municipalities and [ЕКАТТЕ](https://www.nsi.bg/nrnm/ekatte/index) for codes and relationships. A detailed boundary file alone supplies no local statistics.

## Publication rules

1. **Respect geographic coverage.** Show concentration within the published units. Do not invent agricultural zones, spread regional values among provinces or estimate suppressed values. Keep the six-region NUTS 2 layer for 2025. The brief identifies a four-region classification from 1 January 2027. Store each version separately and match the actual source classification for each series.
2. **Preserve meaning.** Count holdings, animals, area (дка), production (т) and average yield (кг/дка) separately. Specialised holdings differ from all holdings growing a crop. For tomatoes, production includes greenhouses while area and yield cover open fields. Use published yield.
3. **Name the denominator.** Distinguish a region's share of national production from a sector's share inside a region. Use a matching published total. Never show a share of an average or divide by zero. Show the reported national figure even where rounding affects regional sums.
4. **Keep gaps visible.** Missing and confidential observations display **„Няма публични данни“** in a distinct colour and in text. A reported zero stays zero. Preserve whether figures are preliminary, final or unstated.
5. **Compare like with like.** Check territory definitions, coverage, unit and method before ranking or calculating changes. Flag breaks in the series in Bulgarian. Keep the original value and unit when converting for display.

## Stage 2 after Agri Data works

[Farmers Marketplace](../mobile/ROADMAP.md) will help people find participating farms and places to buy directly. A region may eventually link to a clearly labelled producer directory. Official statistics and public profiles must remain separate, even when they share boundaries. Farm counts, catalogue activity and sample records cannot fill statistical gaps. Accounts, seller tools, orders, fees and payments have no role in the atlas MVP.
