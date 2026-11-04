# Al Namariq quotation exports

Customer PDF and Excel quotations for Knauf and Skyline use the same shared renderers under src/lib/exporters. Al Namariq is the issuer; the selected system brand is identified beneath the letterhead and in the materials section. Brand-specific commercial terms remain distinct.

Skyline adapts its calculated selling quantities, rates and totals to the shared document model without recalculating its formulas. Customer Excel contains no cost or markup columns. The original formula-based costing workbook is available separately as Internal costing workbook and its filename is marked INTERNAL-COSTING. Keep that download internal.

Gypsemna has no quotation builder yet. Use the same document model and shared renderers when it is implemented.

Validation: npm run test:exports generates Knauf and both Skyline PDF/Excel samples in ignored work/export-branding, checks the A4 layout, customer workbook branding and totals, company logo, and separate costing workbook. Existing workbook and Skyline calculation suites remain applicable.
