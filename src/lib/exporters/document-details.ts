import type { CalculationResult, KnaufSystemDefinition, QuoteMetaData } from '../engine/types';

export type DocumentField = { label: string; value: string };

// A single information hierarchy for every brand and customer document format.
export function quotationDetails(meta: QuoteMetaData, system: KnaufSystemDefinition, calc: CalculationResult) {
  return {
    identity: [
      ...(meta.projectName.trim() ? [{ label: 'PROJECT', value: meta.projectName }] : []),
      { label: 'CLIENT / CONTRACTOR', value: meta.clientName || '-' },
    ],
    system: { label: 'SYSTEM / SPECIFICATION', value: `${meta.brand || 'KNAUF'} | ${system.code} - ${system.name}` },
    commercial: [
      { label: 'SALESPERSON', value: meta.salesman || '-' },
      { label: system.code === 'SKY-TILE-PRODUCT' ? 'QUANTITY' : 'PROJECT AREA', value: `${calc.scaleM2.toLocaleString('en-AE')} m²` },
    ],
    project: meta.projectDetails || [],
    technical: meta.technicalDetails || [],
  };
}
