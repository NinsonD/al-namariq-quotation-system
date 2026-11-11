import assert from 'node:assert/strict';
import fixtures from './skyline-workbook-fixtures.json';
import { calculateSkyline, defaultSkylineQuote, skylineInputSchema, validateSkylineQuote } from '../src/lib/skyline/calculator';

const close = (actual: number, expected: number, label: string) => assert.ok(Math.abs(actual - expected) < 1e-8, `${label}: ${actual} != ${expected}`);
for (const fixture of fixtures) {
  const input = defaultSkylineQuote(fixture.code as 'SKY-RGLW-045' | 'SKY-MRH2-045');
  const calculation = calculateSkyline(input);
  close(calculation.total, fixture.total, `${fixture.code} total`);
  close(calculation.rate, fixture.rate, `${fixture.code} rate`);
  for (const [index, expected] of fixture.items.entries()) {
    const item = calculation.items[index];
    close(item.rawQuantity, expected.raw, `${expected.id} raw`);
    close(item.quantity, expected.quantity, `${expected.id} packs`);
    close(item.unitPrice, expected.price, `${expected.id} sell price`);
    close(item.total, expected.total, `${expected.id} total`);
  }
}
const input = defaultSkylineQuote();
input.area = 731; input.width = 7.4; input.drop = 1.2;
input.hangerCentres = 1.1; input.mainCentres = 1.2; input.furringCentres = 0.4; input.screwCentres = 0.3;
input.items[0].productName = 'SKYLINE / mixed-brand board';
input.items[0].dim1 = 1.22; input.items[0].dim2 = 2.44;
input.items[0].cost = 21; input.items[0].markupPercent = 22;
const changed = calculateSkyline(input);
close(changed.length, 731 / 7.4, 'length responds to width');
close(changed.items[0].quantity, 731 / (1.22 * 2.44), 'editable pack dimensions');
close(changed.items[0].unitPrice, 21 * 1.22, 'cost markup');
close(changed.items[1].rawQuantity, 731 / 1.2, 'main centres');
close(changed.items[2].rawQuantity, 731 / 0.4, 'furring centres');
close(changed.items[3].rawQuantity, 731 / (1.2 * 1.1) * 1.2 * 1.1, 'suspension');
close(changed.items[4].rawQuantity, 2 * (7.4 + 731 / 7.4), 'perimeter');
close(changed.items[6].rawQuantity, changed.items[4].quantity * input.items[4].dim2 / 0.3, 'template hammer dependency');
assert.equal(changed.items[0].productName, 'SKYLINE / mixed-brand board');
assert.notEqual(changed.items[3].quantity, changed.items[4].quantity, 'same product description retains distinct application rows');
const custom = { ...input.items[0], id: 'custom', quantityKind: 'manual' as const, manualQuantity: 21, dim1: 1, dim2: 3 };
const extended = calculateSkyline({ ...input, items: [...input.items, custom] });
close(extended.items.at(-1)!.quantity, 7, 'manual material packs');
const overridden = calculateSkyline({ ...input, items: input.items.map((item, i) => i === 0 ? { ...item, quantityOverride: 5 } : item) });
close(overridden.items[0].quantity, 5, 'single item quantity override');
close(overridden.items[0].total, 5 * overridden.items[0].unitPrice, 'overridden line total');
close(overridden.items[1].quantity, changed.items[1].quantity, 'other item unchanged');
for (const patch of [{ area: 0 }, { width: 0 }, { mainCentres: 0 }, { drop: -1 }, { area: NaN }]) assert.equal(skylineInputSchema.safeParse({ ...input, ...patch }).success, false);
assert.throws(() => calculateSkyline({ ...input, items: input.items.map((item, i) => i === 0 ? { ...item, dim2: 0 } : item) }));
assert.throws(() => calculateSkyline({ ...input, items: input.items.filter(item => item.id !== 'row-21') }));
assert.equal(skylineInputSchema.safeParse({ ...input, items: [...input.items, input.items[0]] }).success, false);
assert.throws(() => validateSkylineQuote({ ...input, quoteNumber: 'SKY-TEST', projectName: 'Test', clientName: 'Test', status: 'ISSUED', items: input.items.map(item => ({ ...item, cost: 0 })) }));
console.log('SKYLINE: both workbook variants, 22 rows, editable geometry/pricing, manual rows and invalid inputs passed.');
