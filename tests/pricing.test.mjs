import assert from 'node:assert/strict';
import { calculateExportQuote, buildTierMatrix } from '../src/pricing.js';

const base = {
  shape: 'tower',
  qty: 300,
  term: 'FOB',
  blankRmb: 42,
  craftRmb: 9,
  boxRmb: 14,
  weightKg: 1.15,
  exchangeRate: 7.22,
  targetMarginPct: 38,
  airRateRmbPerKg: 46,
  seaRateRmbPerKg: 14,
};

const q = calculateExportQuote(base);
assert.equal(q.qty, 300);
assert.equal(q.discount, 0.94);
assert.ok(q.exwUnitUsd < q.fobUnitUsd);
assert.ok(q.fobUnitUsd < q.ddpSeaUnitUsd);
assert.ok(q.ddpSeaUnitUsd < q.ddpAirUnitUsd);
assert.equal(q.cartons, Math.ceil(300 / 12));
assert.ok(q.totalCbm > 0.9 && q.totalCbm < 1.1);
assert.ok(q.totalNetProfitRmb > 10000);

const matrix = buildTierMatrix(base, [50, 200, 500, 1000]);
assert.equal(matrix.length, 4);
assert.ok(matrix[0].fobUnitUsd > matrix[3].fobUnitUsd, 'Higher MOQ should yield lower unit price');

console.log('ALL CRYSTAL STUDIO PRICING & CBM TESTS PASSED ✓', {
  fobUnitUsd: q.fobUnitUsd,
  ddpSeaUnitUsd: q.ddpSeaUnitUsd,
  ddpAirUnitUsd: q.ddpAirUnitUsd,
  cartons: q.cartons,
  totalCbm: q.totalCbm,
  totalNetProfitRmb: q.totalNetProfitRmb,
});
