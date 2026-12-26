# Historical and province data

The vegetables and fruit themes cover 2019–2025 at NUTS 2 level. The optional province view in the fruit theme is a separate 2023 survey of planted orchard area. It has twelve groups and preliminary status. Annual fruit data has nine groups before 2024 and ten from 2024 onwards. Filters expose the crops and measures actually present in each edition.

## Retained sources

- [МЗХ historical workbooks](https://www.mzh.government.bg/bg/statistika-i-analizi/istoricheski-danni/) supply vegetables (Table3.2, 2019–2024) and fruit (Table4.2, 2020–2023). The originals are in `src/agri-data/sources/*-history.xls`.
- Fruit for 2019 uses [the original annual results](https://www.mzh.government.bg/media/filer_public/2022/10/25/agrostatistical_result_2019.pdf), tables 4.2, 4.4 and 4.6, PDF pages 14–15. The later workbook's 2019 area block has shifted columns. The original report also supplies 7,388 tonnes for plums in BG33, where the workbook has 7,338.
- The [2023 province survey](https://www.mzh.government.bg/media/filer_public/2025/01/17/ra448_publicationstructureorchard2023-preliminaryresults.pdf), tables 1–2, supplies planted areas by the location of the orchards. It does not supply province-level annual production or yield. Its dash means no occurrence and is imported as zero. Confidential observations remain null.
- Existing fruit datasets for 2024–2025 and vegetables for 2025 retain their separately imported bulletin sources. The workbook differs from the 2025 vegetable bulletin in onion area for BG41 (140 versus 139 ha). The app continues to use the cited bulletin for that year.

The 2019 vegetables workbook reports a national strawberry area of 703 ha while its six regional figures total 725 ha. Preserve both, and display the source discrepancy in the source notes. Do not silently force totals to match.

## Reproduce the import

From the repository root, use a Python environment containing `xlrd==2.0.2` and `pypdf`, then run `python src/agri-data/scripts/import-history.py`. The script reads only the retained original files, verifies geographic coverage, logs overlapping edition differences and writes the added JSON datasets. It does not change the existing bulletin imports. Publication dates for the workbooks and structural survey are their Ministry listing dates. The annual compilation retains its 2022 upload date and 2019 reference year.

Run `npm test`, `npm run typecheck` and `npm run lint -- src tests` after imports. Browser checks should include year switching, changing geography, source labels, region selection and reopening a province link. Production and province survey values use different definitions and remain separate. Historical source editions may contain revisions.

The map reuses the bundled simplified geoBoundaries province geometry and records the geographic level with each dataset. Validate boundaries against the matching official NSI edition before public publication.



## Additional themes

- **Field crops** cover twelve groups in 2019–2025, including wheat, barley, grain maize, rye, oats, sunflower, rapeseed, coriander, triticale, silage maize, alfalfa and hay meadows. The retained field-crop workbook supplies 2020–2024. The original 2019 annual report supplies that year's table 2.3 on PDF pages 9–10 because some workbook areas are displaced. Bulletin [476](https://www.mzh.government.bg/media/filer_public/2026/07/02/ra476_publicationcrops2025.pdf), tables 5–6, supplies 2025. The 2025 silage-maize definition explicitly includes energy use.
- **Vineyards** cover wine-grape totals and table grapes for 2019–2025. The retained vineyard workbook supplies 2019–2024. Bulletin [470](https://www.mzh.government.bg/media/filer_public/2026/03/31/ra470-vinewine2025.pdf), tables 2–4, supplies 2025. The later workbook's 2025 wine-grape columns contain totals including table grapes. The bulletin correctly separates 24,128 ha and 105,361 tonnes of wine grapes from 2,103 ha and 10,434 tonnes of table grapes.
- **Livestock** covers cattle, dairy cows, buffaloes, pigs, sheep and goats in 2019–2025 from the livestock workbook, sheet Animals_2017_2025_NUTS2. The reference date is 1 November. Values for 2019–2024 are in thousands of heads and use a display factor of 1,000. The 2025 block is already in heads. Dairy cows are a subset of cattle. Poultry is outside this initial livestock page.
- **Beekeeping** covers 2019–2025 from Table11.2 of the beekeeping workbook. Holdings, bee colonies and annual honey production are independent measures. For 2019, original bulletin 368 table 1 supersedes a typo in the later workbook: BG34 has 168,601 colonies, not 158,601. Regional totals reconcile with 867,561. The original PDF is retained and the importer reproduces the correction.
- **Farm structure** covers 2020 and 2023 from [IFS2023 general characteristics](https://www.mzh.government.bg/media/filer_public/2025/12/11/bg_ifs2023_table_1_general_characteristics_bg_en.xlsx), table 1.2. It shows holdings, UAA including common grazing land and the published mean UAA across all holdings. The survey estimates can be fractional. Holdings are displayed with two decimal places. They represent the survey population above the IFS thresholds.

Retained files are under `src/agri-data/sources/`. Run `python src/agri-data/scripts/import-sectors.py` from the repository root in an environment containing `xlrd==2.0.2`, `openpyxl` and `pypdf` to reproduce these five themes. The script checks coverage, retains publication metadata and flags differences between regional sums and published totals. It then uses the original annual reports for the cases described above.

The home page links explicitly open NUTS 2. Dataset selection also prefers NUTS 2 when no geography is requested, even if an array lists a province dataset first. An explicit shared province link still opens the requested 2023 orchard survey. Map shapes suppress the browser's rectangular focus outline and retain a visible geographic contour for keyboard users.


## Cross-source audit

See [the 26 December 2026 audit](DATA_AUDIT_2026-12-26.md) for the Eurostat comparison, confirmed correction and unresolved edition differences.

### Decisions after the cross-source audit

The eight 2025 field-crop differences match the earlier preliminary bulletin 467 in Eurostat. Retain later bulletin 476 and its matching regional tables. Grape maps cover vineyards only; combined Ministry totals including pergola vines reconcile with Eurostat all-grape totals in every 2019–2025 year. Individual Eurostat wine/table allocations are not established by this aggregate check. Original fruit bulletin 438 confirms the two 2023 Ministry observations; the unexplained Eurostat alternatives remain disclosed rather than silently substituted.

The [source decision manifest](../src/agri-data/audits/crop-reconciliation-2026-12-26.json) stores all 22 dispositions and reader notes. The retained API snapshot uses national humidity and thousand tonnes; conversion to tonnes occurs only in the audit. `scripts/source_quality.py` preserves these notes during either import. Source qualifications are separate from calculated regional-sum warnings.
