# Insulation division

Generic material quotation creator for rock wool, glass wool, elastomeric foam, PIR/PUR, XPS/EPS and accessories. No manufacturer prices, approved ratings or regulatory limits are assumed. All thickness, density, conductivity, facing, fire and approval data are user-entered from project-approved product documentation. Rates are selling prices in AED excluding VAT.

Quantity: non-pack units = required quantity x (1 + allowance / 100). Pack units take required coverage in m2, apply the allowance, divide by positive m2 per pack and round up. The entered project area is only the denominator for the overall quote rate. It does not drive line quantities. R = thickness in metres / declared conductivity is for one insulation layer only, not the assembly U-value. Zero conductivity/thickness means no R-value is declared.

Sources reviewed 22 October 2026:
- Dubai Municipality Dubai Building Code and U-value resources: https://www.dm.gov.ae/municipality-business/planning-and-construction/dubai-building-code-2/
- DCL thermal insulation certification scope: https://www.dm.gov.ae/wp-content/uploads/2020/05/DM-DCLD-RD-DP21-2210-IC-Thermal-insulation-as-per-UAE-F-S-Safety-Code-of-Pr.-2018-R2.pdf
The DCL document distinguishes materials/components from systems/assemblies. Dubai references are not asserted as universal limits for every UAE emirate. Use the authority having jurisdiction and approved project design.

Online division symbol: Lucide layers, https://github.com/lucide-icons/lucide/blob/main/icons/layers.svg. Teal stroke applied; local licence in public/brands/insulation-LICENSE.txt. Generic division symbol, not a manufacturer's trademark.

Separate InsulationQuotation table; source data does not share Skyline or Knauf tables. Transactional INS yearly sequence and QuotationRegister history. PDF and Excel use common Al Namariq renderers. Existing API role and origin checks retained. Administrators/estimators prepare material specifications and prices; Sales follows existing restricted-item permissions. Approved product pricing catalog is not included yet.

Validation: npm run test:insulation. HTTP test uses localhost3101 and an isolated work/insulation-test.db copy, preserving real quotation numbers and records.

## ERP quotation workflow (22 October 2026)

Reworked from user-supplied SAL-QTN-2024-03364.pdf and the requested five columns: Description, Qnty, UOM, Unit Rate, Net Amount. New quotations use DIRECT pricing: net line = quantity x unit rate, rounded to two decimals, regardless of pack unit. Quantity dropdown offers common quantities plus custom decimal entry. Description is free text, including specifications and dimensions. No project area is required.

Tax percent is editable (5 percent default from the sample). Tax is rounded to two decimals on the sum of net lines. Grand total = net + tax; optional nearest-dirham rounding applies only to payable amount. Amount in words describes the payable amount. Reporting continues to use selling value excluding VAT so cross-division summaries remain comparable.

Missing new fields on existing payloads default to LEGACY pricing, zero tax and no payable rounding. Prior coverage/allowance rules remain in effect for those saved records until explicit conversion keeps their supply quantities. The old reference's customer, dated terms, sales reference and prices are not production defaults. Its two lines and totals are verified in npm run test:insulation:erp. No certification badges or third-party brand marks were copied from the PDF.
