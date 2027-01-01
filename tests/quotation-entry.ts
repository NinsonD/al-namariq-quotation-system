import assert from 'node:assert/strict';
import {parsePastedItems,insulationPasteUnit} from '../src/lib/quotation/pasted-items';
import {validityDaysBetween,validUntilDate} from '../src/lib/quotation/validity';

const rows=parsePastedItems('Board\t1.5\tSHT\t23.125\nInsulation\t42\tSQM\t');
assert.deepEqual(rows,[{description:'Board',quantity:1.5,unit:'SHT',rate:23.125},{description:'Insulation',quantity:42,unit:'SQM',rate:null}]);
assert.equal(insulationPasteUnit('SHT'),'sheet');
assert.equal(insulationPasteUnit('SQM'),'m2');
assert.equal(insulationPasteUnit('M'),'M');
assert.equal(insulationPasteUnit('M2'),'m2');
assert.equal(insulationPasteUnit('unknown'),null);
assert.throws(()=>parsePastedItems('Board\t1,000\tPCS\t1'),/Row 1/);
assert.throws(()=>parsePastedItems('Board\t0\tPCS\t1'),/positive quantity/);
assert.throws(()=>parsePastedItems('Board\t1\tPCS\t-1'),/rate/);
assert.equal(validUntilDate('2026-12-31',1),'2027-01-01');
assert.equal(validityDaysBetween('2028-02-01','2028-02-29'),28);
console.log('Pasted item validation, units and year-end validity passed.');
