// Real B2B Export Factory BOM Costing, CBM/Volumetric Freight & Multi-Tier Quote Engine

export const SHAPE_SPECS = {
  tower: {
    id: 'tower',
    name: '钻切高塔奖杯 (Diamond Tower)',
    enName: 'Optical K9 Faceted Diamond Tower Trophy',
    dimensionsMm: '80 × 60 × 210 mm',
    defaultBlankRmb: 42,
    defaultWeightKg: 1.15,
    pcsPerCarton: 12,
    cartonCm: [42, 34, 28],
    skuPrefix: 'K9-TWR',
  },
  cube: {
    id: 'cube',
    name: '3D 激光内雕方体 (Laser Cube)',
    enName: '3D Subsurface Laser Engraved K9 Crystal Cube',
    dimensionsMm: '80 × 80 × 120 mm',
    defaultBlankRmb: 34,
    defaultWeightKg: 1.45,
    pcsPerCarton: 16,
    cartonCm: [40, 40, 30],
    skuPrefix: 'K9-CUB',
  },
  octagon: {
    id: 'octagon',
    name: '八角斜切纪念盘 (Octagon Plaque)',
    enName: 'Beveled Octagon K9 Crystal Recognition Plaque',
    dimensionsMm: '160 × 160 × 35 mm',
    defaultBlankRmb: 48,
    defaultWeightKg: 1.25,
    pcsPerCarton: 12,
    cartonCm: [44, 38, 26],
    skuPrefix: 'K9-OCT',
  },
  iceberg: {
    id: 'iceberg',
    name: '冰山切面雕塑奖座 (Alpine Peak)',
    enName: 'Sculpted Faceted K9 Crystal Iceberg Award',
    dimensionsMm: '115 × 45 × 195 mm',
    defaultBlankRmb: 46,
    defaultWeightKg: 1.05,
    pcsPerCarton: 14,
    cartonCm: [44, 36, 26],
    skuPrefix: 'K9-ICE',
  },
};

export const CRAFT_SPECS = {
  laser: { id: 'laser', label: '3D 激光磨砂内雕', enLabel: '3D Subsurface Laser Etching', defaultRmb: 9 },
  gold: { id: 'gold', label: 'UV 鎏金浮雕彩印', enLabel: 'Metallic Gold UV Relief Printing', defaultRmb: 16 },
  uvcolor: { id: 'uvcolor', label: '高清全彩 UV 印刷', enLabel: 'Full-Color HD UV Direct Printing', defaultRmb: 14 },
};

export const BOX_SPECS = {
  silk: { id: 'silk', label: '绸布内衬黑礼盒', enLabel: 'Silk-Lined Presentation Gift Box', defaultRmb: 14 },
  magnet: { id: 'magnet', label: '磁吸烫金定制礼盒', enLabel: 'Foil-Stamped Magnetic Luxury Gift Box', defaultRmb: 24 },
  kraft: { id: 'kraft', label: '安全缓冲环保纸盒', enLabel: 'Protective Foam-Lined Kraft Carton Box', defaultRmb: 6 },
};

export function getVolumeDiscount(qty) {
  if (qty >= 1000) return 0.84;
  if (qty >= 500) return 0.89;
  if (qty >= 200) return 0.94;
  return 1.0;
}

/**
 * Compute full B2B export quotation from transparent editable factory BOM & logistics parameters.
 */
export function calculateExportQuote(params) {
  const shape = SHAPE_SPECS[params.shape] || SHAPE_SPECS.tower;
  const qty = Math.max(1, Math.round(Number(params.qty) || 200));
  const blankRmb = Math.max(0, Number(params.blankRmb) || 0);
  const craftRmb = Math.max(0, Number(params.craftRmb) || 0);
  const boxRmb = Math.max(0, Number(params.boxRmb) || 0);
  const weightKg = Math.max(0.05, Number(params.weightKg) || shape.defaultWeightKg);
  const exchangeRate = Math.max(1, Number(params.exchangeRate) || 7.22);
  const targetMarginPct = Math.min(80, Math.max(5, Number(params.targetMarginPct) || 35));
  const airRateRmbPerKg = Math.max(0, Number(params.airRateRmbPerKg) || 46);
  const seaRateRmbPerKg = Math.max(0, Number(params.seaRateRmbPerKg) || 14);
  const fobLocalRmb = qty >= 500 ? 2200 : 1450; // Domestic port drayage + customs clearance

  const discount = getVolumeDiscount(qty);
  const unitBomRmb = (blankRmb + craftRmb + boxRmb) * discount;

  // Target gross margin formula: Price = Cost / (1 - Margin)
  const exwUnitRmb = unitBomRmb / (1 - targetMarginPct / 100);
  const exwUnitUsd = exwUnitRmb / exchangeRate;

  // Cartons & CBM & Volumetric Weight (Air divisor 6000)
  const cartons = Math.ceil(qty / shape.pcsPerCarton);
  const [cL, cW, cH] = shape.cartonCm;
  const singleCartonCbm = (cL * cW * cH) / 1e6;
  const totalCbm = cartons * singleCartonCbm;
  const grossWeightKg = qty * weightKg + cartons * 0.9; // +0.9kg outer master carton
  const volWeightKg = (cartons * cL * cW * cH) / 6000;
  const chargeableAirKg = Math.max(grossWeightKg, volWeightKg);

  const fobAddPerUnitRmb = fobLocalRmb / qty;
  const seaFreightPerUnitRmb = (Math.max(grossWeightKg, totalCbm * 167) * seaRateRmbPerKg) / qty;
  const airFreightPerUnitRmb = (chargeableAirKg * airRateRmbPerKg) / qty;

  const fobUnitUsd = (exwUnitRmb + fobAddPerUnitRmb) / exchangeRate;
  const ddpSeaUnitUsd = (exwUnitRmb + seaFreightPerUnitRmb) / exchangeRate;
  const ddpAirUnitUsd = (exwUnitRmb + airFreightPerUnitRmb) / exchangeRate;

  const term = params.term || 'FOB';
  const selectedUnitUsd =
    term === 'EXW' ? exwUnitUsd :
    term === 'DDP_SEA' ? ddpSeaUnitUsd :
    term === 'DDP_AIR' ? ddpAirUnitUsd : fobUnitUsd;

  const unitUsdRounded = Math.round(selectedUnitUsd * 100) / 100;
  const totalUsd = Math.round(unitUsdRounded * qty * 100) / 100;
  const totalRmbRevenue = Math.round(totalUsd * exchangeRate);
  const netProfitPerUnitRmb = exwUnitRmb - unitBomRmb;
  const totalNetProfitRmb = Math.round(netProfitPerUnitRmb * qty);
  const leadDays = qty >= 1000 ? '18–22 天' : qty >= 500 ? '14–16 天' : '10–12 天';

  return {
    qty,
    term,
    discount,
    unitBomRmb: round2(unitBomRmb),
    exwUnitUsd: round2(exwUnitUsd),
    fobUnitUsd: round2(fobUnitUsd),
    ddpSeaUnitUsd: round2(ddpSeaUnitUsd),
    ddpAirUnitUsd: round2(ddpAirUnitUsd),
    selectedUnitUsd: unitUsdRounded,
    selectedUnitRmb: round2(unitUsdRounded * exchangeRate),
    totalUsd: round2(totalUsd),
    totalRmbRevenue,
    totalNetProfitRmb,
    targetMarginPct,
    cartons,
    totalCbm: round2(totalCbm),
    grossWeightKg: round2(grossWeightKg),
    chargeableAirKg: round2(chargeableAirKg),
    leadDays,
  };
}

export function buildTierMatrix(params, tiers = [50, 200, 500, 1000]) {
  return tiers.map((q) => calculateExportQuote({ ...params, qty: q }));
}

function round2(v) {
  return Math.round((Number(v) || 0) * 100) / 100;
}
