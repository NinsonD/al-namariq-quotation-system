import ExcelJS from 'exceljs';
import { generateAlNamariqPDF } from '../exporters/pdf-generator';
import { generateAlNamariqExcel } from '../exporters/excel-generator';
import type { CalculationResult, KnaufSystemDefinition, QuoteMetaData } from '../engine/types';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { calculateSkyline, SKYLINE_NOTE, SKYLINE_TEMPLATES, SkylineQuote, validUntil } from './calculator';

export async function skylineCostingExcel(data: SkylineQuote) {
  const result = calculateSkyline(data);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Al Namariq';
  workbook.calcProperties.fullCalcOnLoad = true;
  const template = SKYLINE_TEMPLATES.find(t => t.code === data.systemCode)!;
  const sheet = workbook.addWorksheet(template.sheet, { pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '15:15' }, views: [{ state: 'frozen', ySplit: 15 }] });
  sheet.columns = [{ width: 6 }, { width: 42 }, { width: 3 }, { width: 24 }, { width: 10 }, { width: 14 }, { width: 10 }, { width: 10 }, { width: 12 }, { width: 14 }, { width: 12 }, { width: 15 }, { width: 17 }, { width: 16 }, { width: 3 }, { width: 15 }, { width: 12 }];
  sheet.mergeCells('B2:Q2'); sheet.getCell('B2').value = `SKYLINE | ${template.name}`;
  sheet.getCell('B2').font = { size: 18, bold: true, color: { argb: 'FF00488E' } }; sheet.getRow(2).height = 32;
  const set = (address: string, value: ExcelJS.CellValue) => { sheet.getCell(address).value = value; };
  set('B3', 'Project name'); set('D3', data.projectName); set('K3', 'Project code'); set('N3', data.projectCode);
  set('B4', 'Client name'); set('D4', data.clientName); set('K4', 'Quote date'); set('N4', new Date(`${data.date}T00:00:00Z`)); sheet.getCell('N4').numFmt = 'yyyy-mm-dd';
  set('B5', 'Revision'); set('D5', data.revision); set('K5', 'Valid until');
  set('N5', { formula: `N4+${data.validityDays}`, result: new Date(`${validUntil(data)}T00:00:00Z`) }); sheet.getCell('N5').numFmt = 'yyyy-mm-dd';
  set('B6', 'Width (m)'); set('D6', data.width); set('K6', 'Supplier'); set('N6', data.supplier);
  set('B7', 'Length (m)'); set('D7', { formula: 'D12/D6', result: result.length }); set('K7', 'Hanger centres (m)'); set('N7', data.hangerCentres);
  set('B8', 'Suspension drop (m)'); set('D8', data.drop); set('K8', 'Main centres (m)'); set('N8', data.mainCentres);
  set('B9', 'Reference'); set('D9', data.quoteNumber); set('K9', 'Furring centres (m)'); set('N9', data.furringCentres);
  set('B10', 'Acoustic STC'); set('D10', data.acousticRating); set('K10', 'Track screw centres (m)'); set('N10', data.screwCentres);
  set('B11', 'Fire rating'); set('D11', data.fireRating); set('K11', 'Salesperson'); set('N11', data.salesman);
  set('B12', 'Total area (m2)'); set('D12', data.area); set('K12', 'Status'); set('N12', data.status);
  sheet.mergeCells('B14:Q14'); set('B14', 'Internal costing workbook: includes cost prices and markups. Quantities remain fractional.'); sheet.getCell('B14').font = { italic: true, color: { argb: 'FF9A3412' }, size: 10 };
  const headings = ['No.', 'Description of materials', '', 'Remarks', 'Factor', 'Calculated qty', 'DIM 1', 'DIM 2', 'Calc. unit', 'Qty / unit', 'UOM', 'Sell / unit AED', 'Total AED', '', '', 'NBM cost AED', 'Markup %'];
  sheet.getRow(15).values = headings; sheet.mergeCells('B15:C15');
  sheet.getRow(15).height = 30;
  sheet.getRow(15).eachCell(cell => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00488E' } }; cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; cell.alignment = { vertical: 'middle', wrapText: true }; });
  const wallIndex = data.items.findIndex(item => item.id === 'row-21');
  const wallRow = wallIndex + 17;
  result.items.forEach((item, index) => {
    const row = index + 17;
    const formulas = {
      area: `D12*E${row}`, main: `(D7/N8)*D6*E${row}`, furring: `(D6/N9)*D7*E${row}`,
      suspension: `(D7/N8)*(D6/N7)*D8*E${row}`, perimeter: `(D6+D7)*2*E${row}`,
      hangers: `(D7/N8)*(D6/N7)*E${row}`, hammer: `(F${wallRow}/G${wallRow})/N10*E${row}`,
      manual: `${item.manualQuantity}`,
    };
    sheet.mergeCells(`B${row}:C${row}`);
    set(`A${row}`, index + 1); set(`B${row}`, item.productName); set(`D${row}`, item.remarks); set(`E${row}`, item.factor);
    set(`F${row}`, { formula: formulas[item.quantityKind], result: item.rawQuantity });
    set(`G${row}`, item.dim1); set(`H${row}`, item.dim2); set(`I${row}`, item.calculationUnit);
    set(`J${row}`, item.quantityOverride !== undefined ? item.quantityOverride : { formula: `F${row}/(G${row}*H${row})`, result: item.quantity }); set(`K${row}`, item.unit);
    set(`L${row}`, { formula: `P${row}*(1+Q${row})`, result: item.unitPrice });
    set(`M${row}`, { formula: `L${row}*J${row}`, result: item.total });
    set(`P${row}`, item.cost); set(`Q${row}`, item.markupPercent / 100);
    sheet.getRow(row).height = 44;
    sheet.getRow(row).eachCell(cell => { cell.font = { name: 'Arial', size: 10 }; cell.alignment = { vertical: 'middle', wrapText: true }; cell.border = { bottom: { style: 'hair', color: { argb: 'FFDBE3EB' } } }; });
    for (const col of ['E', 'F', 'G', 'H', 'J', 'L', 'P']) sheet.getCell(`${col}${row}`).numFmt = '#,##0.0000';
    sheet.getCell(`M${row}`).numFmt = '#,##0.00'; sheet.getCell(`Q${row}`).numFmt = '0.00%';
    for (const col of ['B', 'D', 'E', 'G', 'H', 'I', 'K', 'P', 'Q']) sheet.getCell(`${col}${row}`).font = { name: 'Arial', size: 10, color: { argb: 'FF00488E' } };
  });
  const totalRow = Math.max(31, data.items.length + 19);
  set(`K${totalRow}`, 'Total AED'); set(`N${totalRow}`, { formula: `SUM(M17:M${16 + data.items.length})`, result: result.total });
  set(`K${totalRow + 1}`, 'AED / m2'); set(`N${totalRow + 1}`, { formula: `N${totalRow}/D12`, result: result.rate });
  for (const row of [totalRow, totalRow + 1]) { sheet.getCell(`N${row}`).numFmt = '#,##0.00'; sheet.getCell(`N${row}`).font = { bold: true, color: { argb: 'FF00488E' } }; }
  sheet.mergeCells(`B${totalRow + 3}:Q${totalRow + 3}`); set(`B${totalRow + 3}`, `Payment terms: ${data.paymentTerms}`); sheet.getRow(totalRow + 3).height = Math.max(30, Math.ceil(data.paymentTerms.length / 150) * 15); sheet.getCell(`B${totalRow + 3}`).alignment = { wrapText: true };
  sheet.mergeCells(`B${totalRow + 4}:Q${totalRow + 4}`); set(`B${totalRow + 4}`, SKYLINE_NOTE); sheet.getRow(totalRow + 4).height = 30; sheet.getCell(`B${totalRow + 4}`).alignment = { wrapText: true };
  sheet.pageSetup.printArea = `A1:Q${totalRow + 4}`;
  return workbook.xlsx.writeBuffer();
}

// Adapt the calculation only: all customer documents share the Al Namariq renderers.
export function skylineDocument(data: SkylineQuote) {
  const result = calculateSkyline(data);
  const template = SKYLINE_TEMPLATES.find(t => t.code === data.systemCode)!;
  const meta: QuoteMetaData = { ...data, showSystemOnQuote: data.showSystemOnQuote ?? data.systemCode !== 'SKY-TILE-PRODUCT', brand: 'SKYLINE', terms: [...(data.paymentTerms.trim() ? [`Payment terms: ${data.paymentTerms}`] : []), SKYLINE_NOTE], projectDetails: [
    { label: 'PROJECT CODE', value: data.projectCode || '-' },
    { label: 'REVISION', value: data.revision || '-' },
    { label: 'VALID UNTIL', value: validUntil(data) },
    ...(data.supplier.trim() ? [{ label: 'SUPPLIER', value: data.supplier }] : []),
    ...(data.brandName?.trim() ? [{ label: 'BRAND', value: data.brandName }] : []),
  ], technicalDetails: [
    { label: 'WIDTH', value: `${data.width} m` },
    { label: 'LENGTH', value: `${result.length.toFixed(3)} m` },
    { label: 'SUSPENSION DROP', value: `${data.drop} m` },
    { label: 'HANGER CENTRES', value: `${data.hangerCentres} m` },
    { label: 'MAIN CENTRES', value: `${data.mainCentres} m` },
    { label: 'FURRING CENTRES', value: `${data.furringCentres} m` },
    { label: 'SCREW CENTRES', value: `${data.screwCentres} m` },
    { label: 'ACOUSTIC STC', value: data.acousticRating },
    { label: 'FIRE RATING', value: data.fireRating },
  ] };
  if (data.systemCode === 'SKY-TILE-PRODUCT') { meta.details = []; meta.technicalDetails = []; meta.projectDetails = [...(data.supplier.trim() && data.supplier.trim().toUpperCase() !== 'SKYLINE' ? [{ label: 'SUPPLIER', value: data.supplier }] : []), ...(data.brandName?.trim() ? [{ label: 'BRAND', value: data.brandName }] : [])]; meta.terms = [...(data.paymentTerms.trim() ? [`Payment terms: ${data.paymentTerms}`] : []), 'VAT is calculated as shown in the quotation totals.']; }
  const system: KnaufSystemDefinition = { code: data.systemCode, name: template.name, category: 'CEILING', supportsDeflection: false, baseMaterials: [] };
  const calc: CalculationResult = { scaleM2: data.area, baseItems: result.items.map(item => ({
    productName: `${item.productName}${item.remarks ? ` (${item.remarks})` : ''}`, factorPerM2: item.quantity / data.area, factorOverridden: true,
    unit: item.unit, totalQuantity: item.quantity, unitPriceAed: item.unitPrice, totalPriceAed: item.total, isHeadDeflection: false,
  })), deflectionItems: [], baseTotalAed: result.total, baseRatePerM2: result.rate, deflectionTotalAed: 0, deflectionRatePerM2: 0, grandTotalAed: result.total, grandRatePerM2: result.rate };
  return { meta, system, calc };
}
export async function skylinePdf(data: SkylineQuote) {
  const { meta, system, calc } = skylineDocument(data);
  return generateAlNamariqPDF(meta, system, calc);
}
export async function skylineExcel(data: SkylineQuote) {
  const { meta, system, calc } = skylineDocument(data);
  return generateAlNamariqExcel(meta, system, calc, await readFile(path.join(process.cwd(), 'public/logo/logo.png')));
}
