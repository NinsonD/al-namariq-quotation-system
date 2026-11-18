type QuotationIdentity = { clientName?: string; companyName?: string; projectName?: string; quoteNumber?: string };

function clean(value: string | undefined, limit: number): string {
  return Array.from((value || '').normalize('NFC').replace(/[\x00-\x1f\x7f<>:"/\\|?*]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/g, '')).slice(0, limit).join('').replace(/[. ]+$/g, '');
}

export function quotationFilename(identity: QuotationIdentity, extension: 'pdf' | 'xlsx', suffix = ''): string {
  const label = clean(identity.clientName, 80) || clean(identity.companyName, 80) || clean(identity.projectName, 80);
  const reference = clean(identity.quoteNumber, 80) || 'Quotation';
  return `${label ? `${label} - ` : ''}${reference}${suffix ? ` - ${clean(suffix, 40)}` : ''}.${extension}`;
}

export function quotationContentDisposition(identity: QuotationIdentity, extension: 'pdf' | 'xlsx', disposition: 'inline' | 'attachment' = 'attachment', suffix = ''): string {
  const name = quotationFilename(identity, extension, suffix);
  const ascii = name.normalize('NFKD').replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(name).replace(/['()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `${disposition}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}
