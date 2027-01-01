import { NextRequest, NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/auth/security';
import { reportFilters, quotationReport, safeCsv, brandNames, dubaiDate } from '@/lib/quotation/reports';

export async function GET(req: NextRequest) {
  const user = await requireApiUser(req); if (user instanceof NextResponse) return user;
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const parsed = reportFilters.safeParse(params);
  if (!parsed.success) return NextResponse.json({ error: 'Check the report dates and filters.' }, { status: 400 });
  try {
    const report = await quotationReport(parsed.data);
    if (params.format === 'csv') {
      const header = ['Serial number', 'Original reference', 'Brand', 'System', 'Saved date (Dubai)', 'Customer', 'Project', 'Salesperson', 'Status', 'Area m2', 'Value AED excl. VAT', 'Deleted'];
      const rows = report.records.map(row => [row.serialNumber, row.reference, brandNames[row.brand], row.systemCode, dubaiDate(row.quotedAt), row.clientName, row.projectName, row.salesperson, row.status, row.area, row.totalAed, row.deletedAt ? 'Yes' : 'No']);
      return new NextResponse('\uFEFF' + [header, ...rows].map(row => row.map(safeCsv).join(',')).join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="quotation-report.csv"', 'Cache-Control': 'no-store' } });
    }
    if (params.format === 'xlsx') {
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      const summary = workbook.addWorksheet('Summary');
      summary.addRows([['Quotation report', 'Al Namariq'], ['Generated (Dubai)', new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dubai' })], ['From', parsed.data.from || 'All dates'], ['To', parsed.data.to || 'All dates'], ['Brand', parsed.data.brand], ['Status', parsed.data.view === 'issued' ? 'ISSUED (latest within filters)' : parsed.data.status], ['Search', parsed.data.search], ['Salesperson', parsed.data.salesperson], ['Include deleted', parsed.data.deleted], ['Quotations', report.count], ['Active value AED', report.totalValue], ['Approved value AED', report.approvedValue], ['Value basis', parsed.data.view === 'issued' ? 'Latest currently issued version within filters; excludes VAT. Quotation value is not booked revenue.' : 'Excludes cancelled/deleted quotations and VAT. Quotation value is not booked revenue.']]);
      summary.columns = [{ width: 28 }, { width: 85 }]; summary.getRow(1).font = { bold: true, size: 16 };
      for (const cell of ['B11', 'B12']) summary.getCell(cell).numFmt = '#,##0.00';
      const sheet = workbook.addWorksheet('Quotations', { views: [{ state: 'frozen', ySplit: 1 }] });
      sheet.columns = ['Serial number', 'Original reference', 'Brand', 'System', 'Saved date (Dubai)', 'Customer', 'Project', 'Salesperson', 'Status', 'Area m2', 'Value AED excl. VAT', 'Deleted'].map((header, index) => ({ header, key: String(index), width: [27, 27, 16, 25, 18, 32, 35, 25, 18, 15, 22, 12][index] }));
      for (const row of report.records) sheet.addRow([row.serialNumber, row.reference, brandNames[row.brand], row.systemCode, new Date(row.quotedAt.getTime() + 4 * 60 * 60 * 1000), row.clientName, row.projectName, row.salesperson, row.status, row.area, row.totalAed, row.deletedAt ? 'Yes' : 'No']);
      sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00488E' } };
      sheet.getColumn(5).numFmt = 'yyyy-mm-dd hh:mm'; sheet.getColumn(10).numFmt = '#,##0.0000'; sheet.getColumn(11).numFmt = '#,##0.00'; sheet.autoFilter = { from: 'A1', to: `L${report.records.length + 1}` };
      return new NextResponse(new Uint8Array(await workbook.xlsx.writeBuffer()), { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="quotation-report.xlsx"', 'Cache-Control': 'no-store' } });
    }
    return NextResponse.json({ ...report, records: undefined }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ error: 'The report could not be loaded. Try again.' }, { status: 503 }); }
}
