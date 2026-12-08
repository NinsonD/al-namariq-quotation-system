import { splitTerm } from '../quotation/term-layout';
import { PDFDocument, rgb, StandardFonts, PDFPage, PDFFont, PDFImage } from 'pdf-lib';
import { CalculationResult, QuoteMetaData, KnaufSystemDefinition } from '../engine/types';
import { AL_NAMARIQ_TERMS } from './excel-generator';
import fs from 'fs';
import path from 'path';
import { quotationDetails, type DocumentField } from './document-details';

// Official Al Namariq Color Palette
const COLOR_BLUE = rgb(0 / 255, 72 / 255, 142 / 255); // #00488e
const COLOR_NAVY = rgb(0 / 255, 45 / 255, 90 / 255); // #002d5a
const COLOR_ORANGE = rgb(248 / 255, 108 / 255, 41 / 255); // #f86c29
const COLOR_EMERALD = rgb(16 / 255, 120 / 255, 80 / 255);
const COLOR_LIGHT_BLUE = rgb(240 / 255, 246 / 255, 253 / 255);
const COLOR_LIGHT_EMERALD = rgb(240 / 255, 253 / 255, 244 / 255);
const COLOR_ZEBRA = rgb(248 / 255, 250 / 255, 252 / 255);
const COLOR_TEXT_DARK = rgb(15 / 255, 23 / 255, 42 / 255); // slate-900
const COLOR_TEXT_MUTED = rgb(100 / 255, 116 / 255, 139 / 255); // slate-500
const COLOR_BORDER = rgb(203 / 255, 213 / 255, 225 / 255); // slate-300
const COLOR_WHITE = rgb(1, 1, 1);

// Page Geometry (Standard A4 in points: 595.28 x 841.89)
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 36;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 523.28

function wrapText(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = []; let line = '';
  for (const word of text.split(/\s+/)) {
    if (font.widthOfTextAtSize(word, size) > width) {
      if (line) { lines.push(line); line = ''; }
      let chunk = '';
      for (const char of word) {
        if (chunk && font.widthOfTextAtSize(chunk + char, size) > width) { lines.push(chunk); chunk = ''; }
        chunk += char;
      }
      line = chunk;
      continue;
    }
    const candidate = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(candidate, size) > width) { lines.push(line); line = word; }
    else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}
export async function generateAlNamariqPDF(
  meta: QuoteMetaData,
  system: KnaufSystemDefinition,
  calc: CalculationResult,
  customLogoBuffer?: Buffer | Uint8Array | ArrayBuffer
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();

  // Embed standard vector fonts
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);


  // Load logo
  let logoImage: PDFImage | null = null;
  try {
    let logoData: Buffer | Uint8Array | ArrayBuffer | undefined = customLogoBuffer;
    if (!logoData && typeof window === 'undefined') {
      const defaultLogoPath = path.join(process.cwd(), 'public', 'logo', 'logo.png');
      if (fs.existsSync(defaultLogoPath)) {
        logoData = fs.readFileSync(defaultLogoPath);
      }
    }
    if (logoData) {
      const bytes = logoData instanceof Uint8Array ? logoData : new Uint8Array(logoData);
      logoImage = await pdfDoc.embedPng(bytes);
    }
  } catch (e) {
    console.warn('Could not embed logo in PDF:', e);
  }

  // Helper to create a new page
  function createPage(): { page: PDFPage; startY: number } {
    const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    if (pdfDoc.getPageCount() > 1) {
      page.drawText('AL NAMARIQ | COMMERCIAL QUOTATION', { x: MARGIN_X, y: PAGE_HEIGHT - 32, size: 8, font: fontBold, color: COLOR_BLUE });
      page.drawText(meta.quoteNumber, { x: MARGIN_X, y: PAGE_HEIGHT - 45, size: 7, font: fontRegular, color: COLOR_TEXT_MUTED });
      return { page, startY: PAGE_HEIGHT - 60 };
    }
    return { page, startY: PAGE_HEIGHT - 36 };
  }

  let { page, startY: y } = createPage();

  // 1. HEADER SECTION
  const headerHeight = 87;
  // Logo
  if (logoImage) {
    const logoDims = logoImage.scale(0.35);
    const logoH = Math.min(logoDims.height, 46);
    const logoW = (logoDims.width * logoH) / logoDims.height;
    page.drawImage(logoImage, {
      x: MARGIN_X,
      y: y - logoH,
      width: logoW,
      height: logoH,
    });
  }

  // Company Name & Subtitles
  const textLeft = logoImage ? MARGIN_X + 130 : MARGIN_X;
  page.drawText('AL NAMARIQ BUILDING MATERIAL TRADING CO. LTD', {
    x: textLeft,
    y: y - 10,
    size: 11,
    font: fontBold,
    color: COLOR_BLUE,
  });
  page.drawText(`${meta.brand === 'INSULATION' ? 'Thermal & Acoustic Insulation' : 'Drywall & Ceiling Systems'}${meta.brand === 'SKYLINE' ? '' : ` | ${meta.brand || 'KNAUF'}`}`, {
    x: textLeft,
    y: y - 22,
    size: 8,
    font: fontBold,
    color: COLOR_TEXT_DARK,
  });
  page.drawText('P.O. Box 25569, Industrial Area, Sharjah, UAE • Tel: +971 6 5328033 • Fax: +971 6 5328302', {
    x: textLeft,
    y: y - 33,
    size: 6.8,
    font: fontRegular,
    color: COLOR_TEXT_MUTED,
  });
  page.drawText('Email: sales@alnamariq.ae • Building Material Solutions', {
    x: textLeft,
    y: y - 43,
    size: 6.8,
    font: fontRegular,
    color: COLOR_TEXT_MUTED,
  });

  // Keep quotation details in their own row below the company letterhead.
  const badgeWidth = 145;
  const badgeHeight = 24;
  const badgeX = MARGIN_X;
  const badgeY = y - 80;

  page.drawRectangle({
    x: badgeX,
    y: badgeY,
    width: badgeWidth,
    height: badgeHeight,
    color: COLOR_BLUE,
  });
  page.drawText('COMMERCIAL QUOTATION', {
    x: badgeX + 12,
    y: badgeY + 8,
    size: 8.5,
    font: fontBold,
    color: COLOR_WHITE,
  });

  const reference = `Ref: ${meta.quoteNumber || 'ANM-2026'}`;
  const referenceSize = Math.min(8.5, 8.5 * (CONTENT_WIDTH - badgeWidth - 20) / fontBold.widthOfTextAtSize(reference, 8.5));
  page.drawText(reference, {
    x: PAGE_WIDTH - MARGIN_X - fontBold.widthOfTextAtSize(reference, referenceSize),
    y: badgeY + 13,
    size: referenceSize,
    font: fontBold,
    color: COLOR_ORANGE,
  });
  const quotationDate = `Date: ${meta.date || new Date().toLocaleDateString('en-GB')}`;
  page.drawText(quotationDate, {
    x: PAGE_WIDTH - MARGIN_X - fontRegular.widthOfTextAtSize(quotationDate, 7.5),
    y: badgeY + 2,
    size: 7.5,
    font: fontRegular,
    color: COLOR_TEXT_MUTED,
  });

  y -= headerHeight + 5;

  // Blue Divider
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_WIDTH - MARGIN_X, y },
    thickness: 1.5,
    color: COLOR_BLUE,
  });

  y -= 10;

  // 2. Shared, labelled project card. Values wrap within measured cell widths.
  const details = quotationDetails(meta, system, calc);
  function sectionTitle(title: string) {
    if (y < 110) { const next = createPage(); page = next.page; y = next.startY; }
    page.drawText(title, { x: MARGIN_X, y: y - 8, size: 7, font: fontBold, color: COLOR_BLUE });
    y -= 13;
  }
  function fieldRow(fields: DocumentField[], columns = fields.length) {
    const cellWidth = CONTENT_WIDTH / columns;
    const labelWidths = fields.map(field => fontBold.widthOfTextAtSize(`${field.label}:`, 6) + 6);
    const wrapped = fields.map((field, index) => wrapText(field.value, fontRegular, 7.5, cellWidth - labelWidths[index] - 16));
    const rowHeight = Math.max(18, 8 + Math.max(...wrapped.map(lines => lines.length)) * 9);
    if (y - rowHeight < 70) { const next = createPage(); page = next.page; y = next.startY; }
    page.drawRectangle({ x: MARGIN_X, y: y - rowHeight, width: CONTENT_WIDTH, height: rowHeight, color: COLOR_ZEBRA, borderColor: COLOR_BORDER, borderWidth: 0.4 });
    fields.forEach((field, index) => {
      const x = MARGIN_X + index * cellWidth;
      if (index) page.drawLine({ start: { x, y }, end: { x, y: y - rowHeight }, color: COLOR_BORDER, thickness: 0.4 });
      page.drawText(`${field.label}:`, { x: x + 8, y: y - 12, size: 6, font: fontBold, color: COLOR_TEXT_MUTED });
      wrapped[index].forEach((line, i) => page.drawText(line, { x: x + 8 + labelWidths[index], y: y - 12 - i * 9, size: 7.5, font: fontRegular, color: COLOR_TEXT_DARK }));
    });
    y -= rowHeight;
  }
  sectionTitle('QUOTATION DETAILS');
  fieldRow(details.identity);
  if (meta.showSystemOnQuote !== false) fieldRow([details.system]);
  fieldRow(details.commercial);
  for (let i = 0; i < details.project.length; i += 4) fieldRow(details.project.slice(i, i + 4), 4);
  if (details.technical.length) {
    y -= 6;
    sectionTitle('TECHNICAL SPECIFICATION');
    for (let i = 0; i < details.technical.length; i += 3) fieldRow(details.technical.slice(i, i + 3), 3);
  }
  y -= 8;

  // 3. TABLE COLUMN DEFINITIONS
  const productQuotation = system.code === 'SKY-TILE-PRODUCT';
  const colWidths = [
    22,  // #
    222 + (productQuotation ? 52 : 0), // Description
    productQuotation ? 0 : 52,  // Factor / M²
    30,  // Unit
    62,  // Project Qty
    60,  // Unit Price
    75.28, // Total AED
  ];

  const colX = [
    MARGIN_X,
    MARGIN_X + colWidths[0],
    MARGIN_X + colWidths[0] + colWidths[1],
    MARGIN_X + colWidths[0] + colWidths[1] + colWidths[2],
    MARGIN_X + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3],
    MARGIN_X + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4],
    MARGIN_X + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + colWidths[5],
  ];

  function drawTableHeader(targetPage: PDFPage, targetY: number): number {
    const thHeight = 18;
    targetPage.drawRectangle({
      x: MARGIN_X,
      y: targetY - thHeight,
      width: CONTENT_WIDTH,
      height: thHeight,
      color: COLOR_BLUE,
    });

    const headers = [
      'S.No.',
      'DESCRIPTION',
      'REQ / M²',
      'UNIT',
      'QTY',
      'RATE (AED)',
      'AMOUNT (AED)',
    ];

    headers.forEach((h, i) => {
      if (productQuotation && i === 2) return;
      let hX = colX[i] + 4;
      if (i === 0) hX = colX[i] + 2;
      if (i === 2 || i === 4 || i === 5 || i === 6) {
        const textWidth = fontBold.widthOfTextAtSize(h, 6.8);
        hX = colX[i] + colWidths[i] - textWidth - 5;
      }
      if (i === 3) {
        hX = colX[i] + (colWidths[i] - fontBold.widthOfTextAtSize(h, 6.8)) / 2;
      }

      targetPage.drawText(h, {
        x: hX,
        y: targetY - 12,
        size: i === 0 ? 5.8 : 6.8,
        font: fontBold,
        color: COLOR_WHITE,
      });
    });

    return targetY - thHeight;
  }

  y = drawTableHeader(page, y);

  // Check and handle page overflow
  function ensureSpace(neededHeight: number, tableHeader = true): void {
    if (y - neededHeight < 60) {
      // Add new page
      const next = createPage();
      page = next.page;
      y = next.startY;
      if (tableHeader) y = drawTableHeader(page, y);
    }
  }

  // Section Banner: Base Components
  if (!productQuotation) {
  ensureSpace(16);
  page.drawRectangle({
    x: MARGIN_X,
    y: y - 15,
    width: CONTENT_WIDTH,
    height: 15,
    color: COLOR_LIGHT_BLUE,
    borderColor: COLOR_BORDER,
    borderWidth: 0.5,
  });
  page.drawText(`A. ${meta.brand === 'SKYLINE' ? '' : `${meta.brand || 'KNAUF'} `}SYSTEM COMPONENTS (${calc.baseItems.length} ITEMS)`, {
    x: MARGIN_X + 6,
    y: y - 10.5,
    size: 7,
    font: fontBold,
    color: COLOR_BLUE,
  });
  y -= 15;
  }

  // Render Base Items
  calc.baseItems.forEach((item, index) => {
    const descriptionLines = wrapText(item.productName, fontBold, 7.2, colWidths[1] - 8);
    const rowHeight = Math.max(14, descriptionLines.length * 9 + 5);
    ensureSpace(rowHeight);
    const isZebra = index % 2 === 1;

    if (isZebra) {
      page.drawRectangle({
        x: MARGIN_X,
        y: y - rowHeight,
        width: CONTENT_WIDTH,
        height: rowHeight,
        color: COLOR_ZEBRA,
      });
    }

    // Border line bottom
    page.drawLine({
      start: { x: MARGIN_X, y: y - rowHeight },
      end: { x: PAGE_WIDTH - MARGIN_X, y: y - rowHeight },
      thickness: 0.4,
      color: COLOR_BORDER,
    });

    // Column values
    // Index
    page.drawText(String(index + 1), {
      x: colX[0] + 6,
      y: y - 10,
      size: 7,
      font: fontRegular,
      color: COLOR_TEXT_MUTED,
    });

    // Description
    descriptionLines.forEach((line, index) => page.drawText(line, { x: colX[1] + 4, y: y - 10 - index * 9, size: 7.2, font: fontBold, color: COLOR_TEXT_DARK }));

    // Factor / m²
    const factorText = item.factorPerM2.toFixed(3);
    if (!productQuotation) page.drawText(factorText, {
      x: colX[2] + colWidths[2] - fontRegular.widthOfTextAtSize(factorText, 7) - 4,
      y: y - 10,
      size: 7,
      font: fontRegular,
      color: COLOR_TEXT_DARK,
    });

    // Unit
    page.drawText(item.unit, {
      x: colX[3] + (colWidths[3] - fontRegular.widthOfTextAtSize(item.unit, 7)) / 2,
      y: y - 10,
      size: 7,
      font: fontRegular,
      color: COLOR_TEXT_DARK,
    });

    // Qty
    const qtyText = item.totalQuantity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    page.drawText(qtyText, {
      x: colX[4] + colWidths[4] - fontBold.widthOfTextAtSize(qtyText, 7) - 4,
      y: y - 10,
      size: 7,
      font: fontBold,
      color: COLOR_TEXT_DARK,
    });

    // Rate
    const rateText = item.unitPriceAed.toFixed(3);
    page.drawText(rateText, {
      x: colX[5] + colWidths[5] - fontRegular.widthOfTextAtSize(rateText, 7) - 4,
      y: y - 10,
      size: 7,
      font: fontRegular,
      color: COLOR_TEXT_DARK,
    });

    // Total
    const totalText = item.totalPriceAed.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    page.drawText(totalText, {
      x: colX[6] + colWidths[6] - fontBold.widthOfTextAtSize(totalText, 7.2) - 4,
      y: y - 10,
      size: 7.2,
      font: fontBold,
      color: COLOR_TEXT_DARK,
    });

    y -= rowHeight;
  });

  // Base Subtotal Row
  ensureSpace(16);
  page.drawRectangle({
    x: MARGIN_X,
    y: y - 16,
    width: CONTENT_WIDTH,
    height: 16,
    color: COLOR_LIGHT_BLUE,
    borderColor: COLOR_BLUE,
    borderWidth: 0.6,
  });

  page.drawText(system.code === 'SKY-TILE-PRODUCT' ? 'SUBTOTAL PRODUCTS:' : 'SUBTOTAL BASE SYSTEM ASSEMBLY:', {
    x: colX[1] + 4,
    y: y - 11,
    size: 7.2,
    font: fontBold,
    color: COLOR_BLUE,
  });

  const baseRateLabel = `Rate: AED ${calc.baseRatePerM2.toFixed(2)} / M²`;
  page.drawText(baseRateLabel, {
    x: colX[4] + colWidths[4] - fontBold.widthOfTextAtSize(baseRateLabel, 7) - 4,
    y: y - 11,
    size: 7,
    font: fontBold,
    color: COLOR_BLUE,
  });

  const baseTotalStr = `AED ${calc.baseTotalAed.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  page.drawText(baseTotalStr, {
    x: colX[6] + colWidths[6] - fontBold.widthOfTextAtSize(baseTotalStr, 7.5) - 4,
    y: y - 11,
    size: 7.5,
    font: fontBold,
    color: COLOR_BLUE,
  });

  y -= 16;

  // Head Deflection Items (if present)
  if (calc.deflectionItems && calc.deflectionItems.length > 0) {
    ensureSpace(16);
    page.drawRectangle({
      x: MARGIN_X,
      y: y - 15,
      width: CONTENT_WIDTH,
      height: 15,
      color: COLOR_LIGHT_EMERALD,
      borderColor: COLOR_EMERALD,
      borderWidth: 0.5,
    });
    page.drawText(`B. HEAD DEFLECTION MOVEMENT JOINTS (${calc.deflectionItems.length} ITEMS)`, {
      x: MARGIN_X + 6,
      y: y - 10.5,
      size: 7,
      font: fontBold,
      color: COLOR_EMERALD,
    });
    y -= 15;

    calc.deflectionItems.forEach((item, index) => {
      const descriptionLines = wrapText(item.productName, fontBold, 7.2, colWidths[1] - 8);
      const rowHeight = Math.max(14, descriptionLines.length * 9 + 5);
      ensureSpace(rowHeight);
      const isZebra = index % 2 === 1;

      if (isZebra) {
        page.drawRectangle({
          x: MARGIN_X,
          y: y - rowHeight,
          width: CONTENT_WIDTH,
          height: rowHeight,
          color: COLOR_ZEBRA,
        });
      }

      page.drawLine({
        start: { x: MARGIN_X, y: y - rowHeight },
        end: { x: PAGE_WIDTH - MARGIN_X, y: y - rowHeight },
        thickness: 0.4,
        color: COLOR_BORDER,
      });

      // Index
      page.drawText(String(calc.baseItems.length + index + 1), {
        x: colX[0] + 6,
        y: y - 10,
        size: 7,
        font: fontRegular,
        color: COLOR_TEXT_MUTED,
      });

      // Description
      descriptionLines.forEach((line, index) => page.drawText(line, { x: colX[1] + 4, y: y - 10 - index * 9, size: 7.2, font: fontBold, color: COLOR_TEXT_DARK }));

      // Factor
      const factorText = item.factorPerM2.toFixed(3);
      page.drawText(factorText, {
        x: colX[2] + colWidths[2] - fontRegular.widthOfTextAtSize(factorText, 7) - 4,
        y: y - 10,
        size: 7,
        font: fontRegular,
        color: COLOR_TEXT_DARK,
      });

      // Unit
      page.drawText(item.unit, {
        x: colX[3] + (colWidths[3] - fontRegular.widthOfTextAtSize(item.unit, 7)) / 2,
        y: y - 10,
        size: 7,
        font: fontRegular,
        color: COLOR_TEXT_DARK,
      });

      // Qty
      const qtyText = item.totalQuantity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      page.drawText(qtyText, {
        x: colX[4] + colWidths[4] - fontBold.widthOfTextAtSize(qtyText, 7) - 4,
        y: y - 10,
        size: 7,
        font: fontBold,
        color: COLOR_TEXT_DARK,
      });

      // Rate
      const rateText = item.unitPriceAed.toFixed(3);
      page.drawText(rateText, {
        x: colX[5] + colWidths[5] - fontRegular.widthOfTextAtSize(rateText, 7) - 4,
        y: y - 10,
        size: 7,
        font: fontRegular,
        color: COLOR_TEXT_DARK,
      });

      // Total
      const totalText = item.totalPriceAed.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      page.drawText(totalText, {
        x: colX[6] + colWidths[6] - fontBold.widthOfTextAtSize(totalText, 7.2) - 4,
        y: y - 10,
        size: 7.2,
        font: fontBold,
        color: COLOR_TEXT_DARK,
      });

      y -= rowHeight;
    });

    // Deflection Subtotal Row
    ensureSpace(16);
    page.drawRectangle({
      x: MARGIN_X,
      y: y - 16,
      width: CONTENT_WIDTH,
      height: 16,
      color: COLOR_LIGHT_EMERALD,
      borderColor: COLOR_EMERALD,
      borderWidth: 0.6,
    });

    page.drawText('SUBTOTAL HEAD DEFLECTION MOVEMENT JOINTS:', {
      x: colX[1] + 4,
      y: y - 11,
      size: 7.2,
      font: fontBold,
      color: COLOR_EMERALD,
    });

    const defRateLabel = `Rate: AED ${(calc.deflectionRatePerM2 || 0).toFixed(2)} / M²`;
    page.drawText(defRateLabel, {
      x: colX[4] + colWidths[4] - fontBold.widthOfTextAtSize(defRateLabel, 7) - 4,
      y: y - 11,
      size: 7,
      font: fontBold,
      color: COLOR_EMERALD,
    });

    const defTotalStr = `AED ${(calc.deflectionTotalAed || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    page.drawText(defTotalStr, {
      x: colX[6] + colWidths[6] - fontBold.widthOfTextAtSize(defTotalStr, 7.5) - 4,
      y: y - 11,
      size: 7.5,
      font: fontBold,
      color: COLOR_EMERALD,
    });

    y -= 16;
  }

  // 4. COMMERCIAL GRAND TOTALS (Corporate Blue & Deep Navy Banners)
  const vatPercent = meta.vatPercent ?? 0;
  const vatAmount = Math.round(calc.grandTotalAed * vatPercent) / 100;
  const grossTotal = Math.round((calc.grandTotalAed + vatAmount) * 100) / 100;
  ensureSpace(70, false);
  for (const [label, amount] of (meta.vatPercent === undefined ? [] : [['SUBTOTAL (EXCL. VAT)', calc.grandTotalAed], [`VAT (${vatPercent}%)`, vatAmount]]) as [string, number][]) {
    page.drawText(label, { x: MARGIN_X + 8, y: y - 11, size: 7.5, font: fontBold, color: COLOR_TEXT_DARK });
    const value = `AED ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    page.drawText(value, { x: PAGE_WIDTH - MARGIN_X - fontBold.widthOfTextAtSize(value, 8) - 8, y: y - 11, size: 8, font: fontBold, color: COLOR_TEXT_DARK });
    y -= 16;
  }
  const grandTotalH = 20;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - grandTotalH,
    width: CONTENT_WIDTH,
    height: grandTotalH,
    color: COLOR_BLUE,
  });

  page.drawText(meta.vatPercent === undefined ? 'TOTAL COMMERCIAL OFFER VALUE (EXCL. VAT):' : 'TOTAL COMMERCIAL OFFER VALUE (INCL. VAT):', {
    x: MARGIN_X + 8,
    y: y - 13,
    size: 8,
    font: fontBold,
    color: COLOR_WHITE,
  });

  const grandTotalStr = `AED ${grossTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  page.drawText(grandTotalStr, {
    x: PAGE_WIDTH - MARGIN_X - fontBold.widthOfTextAtSize(grandTotalStr, 11) - 8,
    y: y - 14,
    size: 11,
    font: fontBold,
    color: COLOR_ORANGE,
  });

  y -= grandTotalH;

  // Rate Row
  const rateRowH = 16;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - rateRowH,
    width: CONTENT_WIDTH,
    height: rateRowH,
    color: COLOR_NAVY,
  });

  page.drawText('EFFECTIVE RATE PER M² (INCL. VAT):', {
    x: MARGIN_X + 8,
    y: y - 11,
    size: 7.2,
    font: fontBold,
    color: rgb(191 / 255, 219 / 255, 254 / 255),
  });

  const rateStr = `AED ${(grossTotal / calc.scaleM2).toFixed(2)} / M²${system.code === 'SKY-TILE-PRODUCT' ? '' : ' Standard Project Scale'}`;
  page.drawText(rateStr, {
    x: PAGE_WIDTH - MARGIN_X - fontBold.widthOfTextAtSize(rateStr, 8.5) - 8,
    y: y - 11.5,
    size: 8.5,
    font: fontBold,
    color: COLOR_WHITE,
  });

  y -= rateRowH + 12;

  // 5. OFFICIAL TERMS & CONDITIONS BOX
  const termLines = (meta.terms || AL_NAMARIQ_TERMS).flatMap((term,index) => { const parts=splitTerm(term,index); const labels=wrapText(parts.label,fontBold,6.2,90); const values=wrapText(parts.value,fontRegular,6.2,CONTENT_WIDTH-110); return Array.from({length:Math.max(labels.length,values.length)},(_,i)=>({label:labels[i]||'',value:values[i]||''})); });
  const sigColW = (CONTENT_WIDTH - 20) / 2;
  const authorizedLines = meta.authorizedBy?.trim() ? wrapText(meta.authorizedBy.trim(), fontBold, 6.8, sigColW) : [];
  const signatureHeight = 54 + Math.max(0, authorizedLines.length - 1) * 9;
  const bottomBlockHeight = 22 + termLines.length * 10 + 12 + signatureHeight;
  // Anchor short quotations above the footer; long quotations retain normal pagination.
  if (y - bottomBlockHeight >= 60) y = Math.min(y, 72 + bottomBlockHeight);
  ensureSpace(40, false);
  page.drawText('COMMERCIAL TERMS & CONDITIONS:', { x: MARGIN_X + 8, y: y - 12, size: 6.8, font: fontBold, color: COLOR_BLUE });
  y -= 22;
  for (const line of termLines) {
    ensureSpace(12, false);
    page.drawRectangle({x:MARGIN_X,y:y-10,width:100,height:10,color:rgb(0.95,0.97,0.99),borderColor:COLOR_BORDER,borderWidth:0.4});
    page.drawRectangle({x:MARGIN_X+100,y:y-10,width:CONTENT_WIDTH-100,height:10,borderColor:COLOR_BORDER,borderWidth:0.4});
    if(line.label) page.drawText(line.label, { x: MARGIN_X + 8, y: y - 8, size: 6.2, font: fontBold, color: COLOR_TEXT_MUTED });
    if(line.value) page.drawText(line.value, { x: MARGIN_X + 108, y: y - 8, size: 6.2, font: fontRegular, color: COLOR_TEXT_MUTED });
    y -= 10;
  }
  y -= 12;
  // 6. SIGNATURE & STAMP BLOCK
  ensureSpace(signatureHeight, false);

  // Authorized by
  const sig2X = MARGIN_X;
  page.drawText('AUTHORIZED BY:', { x: sig2X, y: y - 8, size: 6.8, font: fontBold, color: COLOR_BLUE });
  page.drawLine({ start: { x: sig2X, y: y - 32 }, end: { x: sig2X + sigColW, y: y - 32 }, thickness: 0.6, color: COLOR_BORDER });
  authorizedLines.forEach((line, index) => page.drawText(line, { x: sig2X, y: y - 41 - index * 9, size: 6.8, font: fontBold, color: COLOR_TEXT_DARK }));
  page.drawText('Al Namariq Sharjah Branch', { x: sig2X, y: y - 49 - Math.max(0, authorizedLines.length - 1) * 9, size: 5.8, font: fontRegular, color: COLOR_TEXT_MUTED });

  // Customer Acceptance
  const sig3X = MARGIN_X + sigColW + 20;
  page.drawText('CUSTOMER ACCEPTANCE:', { x: sig3X, y: y - 8, size: 6.8, font: fontBold, color: COLOR_TEXT_DARK });
  page.drawLine({ start: { x: sig3X, y: y - 32 }, end: { x: sig3X + sigColW, y: y - 32 }, thickness: 0.6, color: COLOR_BORDER });
  page.drawText('Authorized Signatory & Stamp', { x: sig3X, y: y - 41, size: 6.8, font: fontBold, color: COLOR_TEXT_DARK });
  page.drawText('Date: ____ / ____ / ______', { x: sig3X, y: y - 49, size: 5.8, font: fontRegular, color: COLOR_TEXT_MUTED });

  // 7. FOOTER WITH PAGE NUMBERS ON ALL PAGES
  const totalPages = pdfDoc.getPageCount();
  pdfDoc.getPages().forEach((p, idx) => {
    p.drawLine({
      start: { x: MARGIN_X, y: 24 },
      end: { x: PAGE_WIDTH - MARGIN_X, y: 24 },
      thickness: 0.5,
      color: COLOR_BORDER,
    });
    p.drawText(`Al Namariq Building Material Trading Co. LTD • ${meta.brand === 'SKYLINE' ? '' : `${meta.brand || 'KNAUF'} - `}Sharjah, UAE`, {
      x: MARGIN_X,
      y: 14,
      size: 5.8,
      font: fontRegular,
      color: COLOR_TEXT_MUTED,
    });
    const pageNumText = `Page ${idx + 1} of ${totalPages}`;
    const generatedNote = 'This is a system-generated quotation.';
    p.drawText(generatedNote, { x: (PAGE_WIDTH - fontRegular.widthOfTextAtSize(generatedNote, 5.5)) / 2, y: 6, size: 5.5, font: fontRegular, color: COLOR_TEXT_MUTED });
    p.drawText(pageNumText, {
      x: PAGE_WIDTH - MARGIN_X - fontRegular.widthOfTextAtSize(pageNumText, 5.8),
      y: 14,
      size: 5.8,
      font: fontRegular,
      color: COLOR_TEXT_MUTED,
    });
  });

  return await pdfDoc.save();
}
