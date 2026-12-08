import { splitTerm } from '../quotation/term-layout';
import ExcelJS from 'exceljs';
import { addTechnicalCalculations } from './excel-technical';
import { CalculationResult, QuoteMetaData, KnaufSystemDefinition } from '../engine/types';

export const AL_NAMARIQ_TERMS = [
  '1) Above consumption is based on theoretical calculation. The material requirement is based on the standard Knauf system proposed and does not include wastage or overlaps. It is the responsibility of the customer to verify actual quantity against BOQ, final drawings and site conditions before placing orders. Al Namariq will not be liable for any variations required for the project.',
  '2) Material will be supplied as per bundle/packaging multiple in full trailer load only.',
  '3) Non standard materials leadtime is approx 3-4 weeks upon receipt of confirmed order.',
  '4) Merchandise or imported goods will take 6-8 weeks.',
  '5) Custom made products and sizes may carry a 3% additional charge on standard prices. Confirm the applicable rate when preparing the quotation.',
  '6) Delivery schedule is a must to plan supply and initiate production.',
  '7) The technical proposal for this project will be submitted upon confirmation.',
  '8) Standard sales terms & conditions apply.'
];

export async function generateAlNamariqExcel(
  meta: QuoteMetaData,
  system: KnaufSystemDefinition,
  calc: CalculationResult,
  logoSource?: Buffer | ArrayBuffer | string
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Al Namariq Building Material Trading Co. LTD';
  const safeSheetName = (meta.quoteNumber || 'Quotation').replace(/[\\/*?:\[\]]/g, '_').replace(/^'+|'+$/g, '').slice(0,31) || 'Quotation';
  const ws = wb.addWorksheet(safeSheetName);
  const factorFormulas = addTechnicalCalculations(wb, ws, system, calc);

  // Page Setup
  ws.views = [{ showGridLines: true }];
  ws.columns = [
    { width: 55 }, // A: Product Name
    { width: 12 }, // B
    { width: 12 }, // C
    { width: 12 }, // D
    { width: 12 }, // E
    { width: 16 }, // F: Material Req / m²
    { width: 10 }, // G: Unit
    { width: 22 }, // H: Total Project Qty
    { width: 18 }, // I: Unit Price (AED)
    { width: 20 }, // J: Total Price (AED)
  ];

  // Company Header
  // Try to embed official company logo if supplied
  if (logoSource) {
    try {
      let imageId: number | undefined;
      if (typeof logoSource === 'string') {
        imageId = wb.addImage({
          base64: logoSource,
          extension: 'png',
        });
      } else {
        imageId = wb.addImage({
          buffer: logoSource as unknown as ExcelJS.Buffer,
          extension: 'png',
        });
      }
      if (imageId !== undefined) {
        ws.addImage(imageId, {
          tl: { col: 0.1, row: 0.4 },
          ext: { width: 140, height: 70 },
        });
      }
    } catch (e) {
      console.warn('Could not embed logo in Excel:', e);
    }
  }

  // Company Header (rows 5 & 6)
  ws.mergeCells('A5:J5');
  ws.getCell('A5').value = 'Al Namariq Building Material Trading Co. LTD';
  ws.getCell('A5').font = { size: 14, bold: true, color: { argb: 'FF002060' } };
  ws.getCell('A5').font = { size: 14, bold: true, color: { argb: 'FF00488E' } };

  ws.mergeCells('A6:J6');
  ws.getCell('A6').value = 'P.O. 25569, Sharjah. Ph:(06) 5328033, Fax:(06) 5328302';
  ws.getCell('A6').font = { size: 10, italic: true };
  ws.mergeCells('A7:J7');
  ws.getCell('A7').value = `Date: ${meta.date} | Unit prices in AED, excluding VAT`;
  ws.getCell('A7').font = { size: 10, color: { argb: 'FF64748B' } };

  ws.mergeCells('A8:J8');
  const qCell = ws.getCell('A8');
  qCell.value = 'QUOTATION';
  qCell.font = { size: 13, bold: true };
  qCell.value = meta.brand === 'SKYLINE' ? 'OFFICIAL COMMERCIAL QUOTATION' : `OFFICIAL COMMERCIAL QUOTATION | ${meta.brand || 'KNAUF'}`;
  qCell.font = { size: 13, bold: true, color: { argb: 'FF00488E' } };
  qCell.alignment = { horizontal: 'center' };

  // Project Info Metadata Grid
  ws.getCell('A9').value = meta.projectName.trim() ? 'Project Name:' : ''; 
  ws.getCell('C9').value = meta.projectName;
  ws.getCell('F9').value = 'Client:';
  ws.getCell('H9').value = meta.clientName;

  ws.getCell('A10').value = meta.showSystemOnQuote === false ? '' : 'Product Specified:';
  ws.getCell('C10').value = meta.showSystemOnQuote === false ? '' : system.name;
  ws.getCell('F10').value = system.code === 'SKY-TILE-PRODUCT' ? 'Quantity:' : 'Scale of Project:';
  ws.getCell('H10').value = calc.scaleM2;
  ws.getCell('I10').value = 'M²';

  ws.getCell('A11').value = 'Salesman:';
  ws.getCell('C11').value = meta.salesman;
  ws.getCell('F11').value = 'QTN No:';
  ws.getCell('H11').value = meta.quoteNumber;

  // Reserve measured value ranges so project names cannot spill into neighbours.
  for (const row of [9, 10, 11]) {
    ws.mergeCells(`A${row}:B${row}`);
    ws.mergeCells(`C${row}:E${row}`);
    if (row !== 10) ws.mergeCells(`H${row}:J${row}`);
    for (const col of ['A', 'C', 'F', 'H']) {
      ws.getCell(`${col}${row}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    }
    const left = String(ws.getCell(`C${row}`).value || '');
    const right = String(ws.getCell(`H${row}`).value || '');
    ws.getRow(row).height = Math.max(34, Math.ceil(Math.max(left.length / 40, right.length / 45)) * 14 + 12);
  }

  ['A9', 'F9', 'A10', 'F10', 'A11', 'F11'].forEach((coord) => {
    ws.getCell(coord).font = { bold: true };
  });

  // Table Headers
  // Table Headers styled in Al Namariq Corporate Blue
  const headerRow = 13;
  ws.getCell(`A${headerRow}`).value = 'DESCRIPTION';
  if (system.code === 'SKY-TILE-PRODUCT') ws.mergeCells(`A${headerRow}:F${headerRow}`);
  else ws.getCell(`F${headerRow}`).value = 'REQ / m²';
  ws.getCell(`G${headerRow}`).value = 'UNIT';
  ws.getCell(`H${headerRow}`).value = 'QTY';
  ws.getCell(`I${headerRow}`).value = 'RATE (AED)';
  ws.getCell(`J${headerRow}`).value = 'AMOUNT (AED)';

  ['A', 'F', 'G', 'H', 'I', 'J'].forEach((col) => {
    const c = ws.getCell(`${col}${headerRow}`);
    c.font = { bold: true };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
    c.border = { bottom: { style: 'thin' }, top: { style: 'thin' } };
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00488E' } };
    c.border = { bottom: { style: 'medium' }, top: { style: 'thin' } };
    c.alignment = { vertical: 'middle' };
  });

  let currentRow = 14;
  const startRowBase = currentRow;

  // Render Base Items
  calc.baseItems.forEach((item) => {
    ws.getCell(`A${currentRow}`).value = item.productName;
    if (system.code === 'SKY-TILE-PRODUCT') ws.mergeCells(`A${currentRow}:F${currentRow}`);
    else ws.getCell(`F${currentRow}`).value = !item.factorOverridden && factorFormulas[item.productName] ? { formula: factorFormulas[item.productName], result: item.factorPerM2 } : item.factorPerM2;
    ws.getCell(`G${currentRow}`).value = item.unit;
    ws.getCell(`H${currentRow}`).value = system.code === 'SKY-TILE-PRODUCT' ? item.totalQuantity : { formula: `H10*F${currentRow}`, result: item.totalQuantity };
    ws.getCell(`I${currentRow}`).value = item.unitPriceAed;
    ws.getCell(`J${currentRow}`).value = { formula: `H${currentRow}*I${currentRow}`, result: item.totalPriceAed };

    ws.getCell(`F${currentRow}`).numFmt = '#,##0.0000';
    ws.getCell(`H${currentRow}`).numFmt = '#,##0.000';
    ws.getCell(`I${currentRow}`).numFmt = '#,##0.000';
    ws.getCell(`J${currentRow}`).numFmt = '#,##0.00';
    currentRow++;
  });
  const endRowBase = currentRow - 1;

  // Base Total & Rate/m²
  currentRow++;
  const baseTotalRow = currentRow;
  ws.getCell(`I${baseTotalRow}`).value = 'TOTAL (AED)';
  ws.getCell(`I${baseTotalRow}`).font = { bold: true };
  ws.getCell(`I${baseTotalRow}`).font = { bold: true, color: { argb: 'FF00488E' } };
  ws.getCell(`J${baseTotalRow}`).value = { formula: calc.baseItems.length ? `SUM(J${startRowBase}:J${endRowBase})` : '0', result: calc.baseTotalAed };
  ws.getCell(`J${baseTotalRow}`).font = { bold: true };
  ws.getCell(`J${baseTotalRow}`).font = { bold: true, color: { argb: 'FF00488E' } };
  ws.getCell(`J${baseTotalRow}`).numFmt = '#,##0.00';

  currentRow++;
  const baseRateRow = currentRow;
  ws.getCell(`I${baseRateRow}`).value = 'RATE / m²';
  ws.getCell(`I${baseRateRow}`).font = { bold: true };
  ws.getCell(`J${baseRateRow}`).value = { formula: `J${baseTotalRow}/H10`, result: calc.baseRatePerM2 };
  ws.getCell(`J${baseRateRow}`).font = { bold: true };
  ws.getCell(`J${baseRateRow}`).numFmt = '#,##0.00';

  // Render Deflection Section if included
  if (calc.deflectionItems.length > 0) {
    currentRow += 2;
    ws.getCell(`A${currentRow}`).value = 'Head Deflection Components';
    ws.getCell(`A${currentRow}`).font = { bold: true, italic: true };
    ws.getCell(`A${currentRow}`).value = 'Head Deflection Components (Structural Movement Accommodation)';
    ws.getCell(`A${currentRow}`).font = { bold: true, italic: true, color: { argb: 'FF047857' } };
    currentRow++;
    const startDefRow = currentRow;

    calc.deflectionItems.forEach((item) => {
      ws.getCell(`A${currentRow}`).value = item.productName;
      ws.getCell(`F${currentRow}`).value = !item.factorOverridden && factorFormulas[item.productName] ? { formula: factorFormulas[item.productName], result: item.factorPerM2 } : item.factorPerM2;
      ws.getCell(`G${currentRow}`).value = item.unit;
      ws.getCell(`H${currentRow}`).value = { formula: `H10*F${currentRow}`, result: item.totalQuantity };
      ws.getCell(`I${currentRow}`).value = item.unitPriceAed;
      ws.getCell(`J${currentRow}`).value = { formula: `H${currentRow}*I${currentRow}`, result: item.totalPriceAed };
      ws.getCell(`F${currentRow}`).numFmt = '#,##0.0000';
      ws.getCell(`H${currentRow}`).numFmt = '#,##0.000';
      ws.getCell(`I${currentRow}`).numFmt = '#,##0.000';
      ws.getCell(`J${currentRow}`).numFmt = '#,##0.00';
      currentRow++;
    });
    const endDefRow = currentRow - 1;

    currentRow++;
    const defTotalRow = currentRow;
    ws.getCell(`I${defTotalRow}`).value = 'DEFLECTION TOTAL (AED)';
    ws.getCell(`I${defTotalRow}`).font = { bold: true };
    ws.getCell(`I${defTotalRow}`).font = { bold: true, color: { argb: 'FF047857' } };
    ws.getCell(`J${defTotalRow}`).value = { formula: `SUM(J${startDefRow}:J${endDefRow})`, result: calc.deflectionTotalAed };
    ws.getCell(`J${defTotalRow}`).font = { bold: true };
    ws.getCell(`J${defTotalRow}`).font = { bold: true, color: { argb: 'FF047857' } };
    ws.getCell(`J${defTotalRow}`).numFmt = '#,##0.00';

    currentRow++;
    const grandRow = currentRow;
    ws.getCell(`I${grandRow}`).value = 'GRAND TOTAL (AED)';
    ws.getCell(`I${grandRow}`).font = { bold: true, size: 12 };
    ws.getCell(`I${grandRow}`).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
    ws.getCell(`I${grandRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002D5A' } };
    ws.getCell(`J${grandRow}`).value = { formula: `J${baseTotalRow}+J${defTotalRow}`, result: calc.grandTotalAed };
    ws.getCell(`J${grandRow}`).font = { bold: true, size: 12 };
    ws.getCell(`J${grandRow}`).font = { bold: true, size: 12, color: { argb: 'FFF86C29' } };
    ws.getCell(`J${grandRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF002D5A' } };
    ws.getCell(`J${grandRow}`).numFmt = '#,##0.00';

    currentRow++;
    const grandRateRow = currentRow;
    ws.getCell(`I${grandRateRow}`).value = 'GRAND RATE / m²';
    ws.getCell(`I${grandRateRow}`).font = { bold: true };
    ws.getCell(`J${grandRateRow}`).value = { formula: `J${grandRow}/H10`, result: calc.grandRatePerM2 };
    ws.getCell(`J${grandRateRow}`).font = { bold: true };
    ws.getCell(`J${grandRateRow}`).font = { bold: true, color: { argb: 'FFF86C29' } };
    ws.getCell(`J${grandRateRow}`).numFmt = '#,##0.00';
  }

  if (calc.deflectionItems.length === 0) {
    currentRow += 2;
    ws.getCell(`I${currentRow}`).value = 'GRAND TOTAL (AED)';
    ws.getCell(`J${currentRow}`).value = { formula: `J${baseTotalRow}`, result: calc.grandTotalAed };
    ws.getCell(`J${currentRow}`).numFmt = '#,##0.00';
  }

  if (meta.vatPercent !== undefined) {
    const subtotalRow = calc.deflectionItems.length ? currentRow - 1 : currentRow;
    const vatPercent = meta.vatPercent ?? 0;
    const vatAmount = Math.round(calc.grandTotalAed * vatPercent) / 100;
    currentRow++;
    ws.getCell(`I${currentRow}`).value = `VAT (${vatPercent}%)`;
    ws.getCell(`J${currentRow}`).value = { formula: `ROUND(J${subtotalRow}*${vatPercent}/100,2)`, result: vatAmount };
    ws.getCell(`J${currentRow}`).numFmt = '#,##0.00';
    currentRow++;
    ws.getCell(`I${currentRow}`).value = 'TOTAL INCLUDING VAT';
    ws.getCell(`J${currentRow}`).value = { formula: `ROUND(J${subtotalRow}+J${currentRow - 1},2)`, result: Math.round((calc.grandTotalAed + vatAmount) * 100) / 100 };
    ws.getCell(`J${currentRow}`).numFmt = '#,##0.00';
    ws.getCell(`J${currentRow}`).font = { bold: true, color: { argb: 'FF00488E' } };

  }

  // Additional labelled project and technical fields stay outside commercial terms.
  for (const [title, fields] of [['PROJECT DETAILS', meta.projectDetails], ['TECHNICAL SPECIFICATION', meta.technicalDetails]] as const) {
    if (!fields?.length) continue;
    currentRow += 2;
    ws.mergeCells(`A${currentRow}:J${currentRow}`);
    ws.getCell(`A${currentRow}`).value = title;
    ws.getCell(`A${currentRow}`).font = { bold: true, color: { argb: 'FF00488E' } };
    for (const field of fields) {
      currentRow++;
      ws.mergeCells(`A${currentRow}:B${currentRow}`);
      ws.mergeCells(`C${currentRow}:J${currentRow}`);
      ws.getCell(`A${currentRow}`).value = field.label;
      ws.getCell(`A${currentRow}`).font = { bold: true, color: { argb: 'FF64748B' } };
      ws.getCell(`C${currentRow}`).value = field.value;
      ws.getRow(currentRow).height = Math.max(26, Math.ceil(field.value.length / 120) * 14 + 10);
    }
  }

  // Terms & Conditions
  currentRow += 2;
  ws.getCell(`A${currentRow}`).value = 'Term & Conditions:';
  ws.getCell(`A${currentRow}`).font = { bold: true };
  ws.getCell(`A${currentRow}`).font = { bold: true, color: { argb: 'FF00488E' } };
  currentRow++;

  [...(meta.details || []), ...(meta.terms || AL_NAMARIQ_TERMS)].forEach((term,index) => {
    const parts=splitTerm(term,index);
    ws.mergeCells(`A${currentRow}:B${currentRow}`); ws.getCell(`A${currentRow}`).value=parts.label; ws.getCell(`A${currentRow}`).font={size:9,bold:true};
    ws.mergeCells(`C${currentRow}:J${currentRow}`); ws.getCell(`C${currentRow}`).value=parts.value; ws.getCell(`C${currentRow}`).font={size:9};
    ws.getCell(`A${currentRow}`).alignment=ws.getCell(`C${currentRow}`).alignment={wrapText:true,vertical:'top'};
    ws.getRow(currentRow).height=Math.max(28,Math.ceil(parts.value.length/110)*14,Math.ceil(parts.label.length/20)*14);
    for(let col=1;col<=10;col++){const cell=ws.getRow(currentRow).getCell(col);cell.border={top:{style:'thin',color:{argb:'FFD0D8E0'}},bottom:{style:'thin',color:{argb:'FFD0D8E0'}},left:{style:'thin',color:{argb:'FFD0D8E0'}},right:{style:'thin',color:{argb:'FFD0D8E0'}}};if(col<=2)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF2F7FC'}};}
    currentRow++;
  });

  // Signatures block
  currentRow += 2;
  ws.getCell(`F${currentRow}`).value = `Authorized by: ${meta.authorizedBy?.trim() || '_____________________'}`;
  ws.getCell(`F${currentRow}`).font = { bold: true };

  ws.eachRow(row => { row.eachCell(cell => { cell.alignment = { ...cell.alignment, wrapText: true, vertical: 'middle' }; }); if (row.number >= 13 && row.height === undefined) row.height = 38; });
  ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '13:13', printArea: `A1:J${currentRow}` };
  ws.headerFooter.oddFooter = '&LAl Namariq&CThis is a system-generated quotation.&R&P / &N';
  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

