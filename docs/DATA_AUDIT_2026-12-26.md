# Data audit — 26 December 2026

## Scope and evidence

Structural checks covered all 45 atlas datasets and 5,577 national/regional observation slots, including missing values. Checked finite nonnegative numbers, indicator presence, six-region coverage and additive totals. Both retained-source importers were rerun in an isolated temporary tree; regenerated files matched the repository, excluding import dates, before this correction. This proves reproducibility, not independent correctness of every source cell.

Retrieved Eurostat national crop production directly from its dissemination API (apro_cpnh1, national humidity, HPRD_THS_T, BG, 2019–2025; dataset updated 17 December 2026). Compared 181 mapped national crop/year observations. 159 agree within 5 tonnes, the rounding tolerance for data published in thousand tonnes to two decimal places. The 22 other observations are recorded individually in [the comparison](DATA_AUDIT_2026-12-26_COMPARISON.json). This is national production verification, not verification of every regional area or yield. API multi-region filters returned only BG; no Eurostat regional verification is claimed.

## Confirmed correction

The later beekeeping workbook lists 158,601 colonies for BG34 in 2019. Original [Ministry bulletin 368](https://www.mzh.government.bg/media/filer_public/2020/05/29/ra368-publication-beeshoney2019.pdf), table 1 page 1, reports **168,601**. Both the national total and all six regional rows then reconcile at 867,561. Switched the entire 2019 dataset to this original table, retained the PDF and updated the reproducible importer. The other imported observations match that table, including BG32 holdings and honey. The source date is the upload date; the bulletin itself is dated February 2020. A regression test protects the correction and reconciliation of all three measures.

## Follow-up decisions for the 22 comparisons

Each of the 22 flagged observations now has an explicit source decision in [the reconciliation manifest](../src/agri-data/audits/crop-reconciliation-2026-12-26.json), backed by the retained Eurostat API snapshot and Ministry originals. Dataset quality notes display the qualifications in the website's existing source-details panel; both importers preserve them.

- **Eight 2025 field-crop comparisons — earlier estimate identified.** Eurostat's national-humidity observations match the preliminary [bulletin 467](https://www.mzh.government.bg/media/filer_public/2026/03/31/ra467_publicationcrops2025_preliminarydata.pdf) within its 5-tonne rounding tolerance, for every flagged crop. The website correctly retains later bulletin 476 (June 2026), including its regional figures. No value is replaced by an earlier estimate. This establishes a matching earlier edition; it does not assert why Eurostat has not incorporated the later observations. Both source PDFs are retained.
- **Twelve grape comparisons — retain the explicitly narrower vineyard scope.** The Ministry workbook's Table5.1-5.2 publishes vineyard production, pergola-vine production, and combined production separately. For every year 2019–2025, the combined total matches Eurostat's W1000 (all grapes) within 5 tonnes. The website's wine/table sum equals the Ministry vineyard total exactly. Notes explicitly exclude pergola grapes from the map, whose regional tables do not distribute them. This reconciles the aggregate coverage, not the allocation of extra production to individual Eurostat wine/table categories; that allocation is not confirmed. Preserve the internally consistent vineyard dataset rather than replace only country figures. For 2025 this is also confirmed by bulletin 470 table 3.
- **Two 2023 fruit comparisons — confirmed source disagreement, still open for publisher clarification.** Retained original [bulletin 438](https://www.mzh.government.bg/media/filer_public/2024/05/16/ra438_publicationfruits2023.pdf), table 1 page 1 and table 3 page 2, confirms the website's 10,855 t of apricots and wild apricots and 46,222 t of sweet cherries. It agrees with the later Ministry workbook. Eurostat reports 10,840 t and 46,230 t. Neither difference is accounted for by rounding alone. No published revision or definition explaining these two differences was found. Keep the Ministry country and regional figures together, visibly disclose both alternatives, and do not claim these two differences are numerically resolved.

The original raw comparison remains unchanged as an audit trail. The reconciliation manifest distinguishes the eight edition decisions, twelve scope qualifications, and two open publisher questions. None of these 22 comparisons justified changing a numeric atlas observation in this follow-up. The separate confirmed 2019 beekeeping correction remains applied.

## Other source discrepancies retained

- **2019 grain maize:** published regional production sums to 3,990,180 t, versus national 3,990,190 t in the original report, table 2.3 PDF page 9. Import matches the source; retain the visible quality warning.
- **2019 strawberries:** regional area sums to 725 ha, versus national 703 ha in the cited historical workbook. Still unresolved; retain the warning and published observations.

## Cross-source interpretation

[Eurostat methodology](https://ec.europa.eu/eurostat/cache/metadata/en/apro_cp_esms.htm) distinguishes national and EU standard moisture, and different area concepts. Never replace harvested areas with sown areas, or combine dry matter and fresh-weight production. The EU standard series is a separate comparison basis, not an automatic correction.

Secondary checks included [Agri.bg tomato coverage](https://agri.bg/agrosaveti/pazari/bielgarskiiat-domat-izcezva-ot-poleto-vnosiet-vece-dierzi-polovinata-pazar), [Agri.bg fruit coverage](https://agri.bg/agrosaveti/zemedelie/beraci-ne-sa-vlizali-v-58-ot-ovoshhnite-gradini-prez-2025-g), [Agri.bg grape coverage](https://agri.bg/novini/dramaticen-spad-loziata-davat-vse-po-malko-grozde?comments-order=oldest), [Pchelarstvo.bg](https://pchelarstvo.bg/analizi) and [Govedovad](https://govedovad.com/анализи/). These corroborate selected published totals; they mainly reuse Ministry figures and are not independent surveys. Cucumbers alone and cucumbers including gherkins also have different totals.

## Remaining verification

Obtain publisher clarification for the two 2023 fruit differences and the Eurostat allocation of pergola grape production between wine/table categories; independently check remaining regional figures, areas and yields, province confidentiality and final orchard editions, farm-survey threshold populations, and official boundary versions. Eurostat farm counts rounded to tens must not be used to replace fractional IFS estimates without checking the population. This audit does not certify every observation or complete the release data review.
