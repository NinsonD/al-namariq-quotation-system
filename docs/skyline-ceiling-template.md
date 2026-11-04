# SKYLINE ceiling template

Source: `Template Quotation  - RGLW - MRH2 - 0.45mm metals..xlsx`, supplied by the owner on 21 October 2026. Worksheets `12.5RGLW` and `12.5MR H2`.

The owner classifies these mixed-product ceilings under SKYLINE, Al Namariq's manufacturing brand. Original Gypsemna product descriptions remain editable; this classification does not assert that every component is manufactured by SKYLINE. Knauf data, calculations, saved quotations and exports are separate.

## Source mapping

- D6: width; D7: area / width; D8: suspension drop; D12: area.
- N7:N10: hanger, main-channel, furring and track-screw centres.
- Rows 17:27: eleven distinct material applications. Suspension and perimeter angles remain separate even when their names match.
- E: factor; F: calculated quantity; G × H: quantity supplied per unit; J = F / (G × H).
- P: cost per unit; Q: markup on cost; L = P × (1 + Q); M = J × L. The UI expresses Q as a percentage.
- N31: sum of material totals; N32: total / area. Full precision is retained for calculations; display rounds currency to two decimals. No pack ceiling or quantity rounding is applied.
- Hammer screws use `(J21 × H21) / N10 × E23`, exactly as supplied, including the source's use of adjusted wall-angle quantity rather than raw perimeter. This is preserved in the calculator and Excel export.
- Original supplier and historical sample customer/date fields are not copied into new quotes. Supplier defaults to SKYLINE, dates default to the current Dubai date, validity defaults to 15 days, and actual client/project information is required.
- Acoustic/fire ratings default to `NR`; none are inferred from the brand or board type.

The source contains an unused `IFERROR(#REF!,0)` in `12.5MR H2!Q28`. It is outside the eleven priced material rows and does not contribute to the total; it is not imported. Shared Excel formulas were resolved using their row patterns and checked against cached results.

## Reconciliation

Regular Light Weight: 500 m², 5 m width, 0.6 m suspension drop; 0.9 / 0.9 / 0.6 / 0.6 m centres. Total AED 6,275.134784197532; rate AED 12.550269568395064/m².

MR H2: 200 m² with the same width, drop and centres. Total AED 2,987.1716881234565; rate AED 14.935858440617283/m².

`tests/skyline-workbook-fixtures.json` records the source F/J/L/M values for both sets of eleven rows. `tests/skyline-calculations.ts` compares each quantity, pack conversion, selling rate, line total, grand total and area rate, and exercises edited dimensions and materials.

SKYLINE quotes store validated input snapshots in the additive `SkylineQuotation` table. Every save recomputes totals on the server. PDF downloads omit internal cost/markup columns. Excel downloads are explicitly labelled as containing costs and retain live formulas.
