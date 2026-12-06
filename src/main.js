import { Crystal3DStage } from './crystal3d.js';
import {
  BOX_SPECS,
  CRAFT_SPECS,
  SHAPE_SPECS,
  buildTierMatrix,
  calculateExportQuote,
} from './pricing.js';
import {
  exportFormalQuotationPdf,
  exportN8nWorkflowJson,
  exportShopifyCsv,
} from './exporters.js';

const $ = (id) => document.getElementById(id);

const els = {
  threeContainer: $('threeContainer'),
  selShape: $('selShape'),
  selCraft: $('selCraft'),
  selScene: $('selScene'),
  selLed: $('selLed'),
  inpLine1: $('inpLine1'),
  inpLine2: $('inpLine2'),
  inpLine3: $('inpLine3'),
  inpLogo: $('inpLogo'),
  selFont: $('selFont'),
  rngLogoScale: $('rngLogoScale'),
  rngLogoY: $('rngLogoY'),
  lblScaleVal: $('lblScaleVal'),
  btnToggleSpin: $('btnToggleSpin'),
  btnCapturePack: $('btnCapturePack'),
  btnSnapSingle: $('btnSnapSingle'),
  skuBadge: $('skuBadge'),
  inpFactoryName: $('inpFactoryName'),
  inpBuyerName: $('inpBuyerName'),
  inpQty: $('inpQty'),
  selTerm: $('selTerm'),
  selBox: $('selBox'),
  inpBlankRmb: $('inpBlankRmb'),
  inpCraftRmb: $('inpCraftRmb'),
  inpBoxRmb: $('inpBoxRmb'),
  inpMargin: $('inpMargin'),
  inpWeightKg: $('inpWeightKg'),
  inpRate: $('inpRate'),
  inpSeaRate: $('inpSeaRate'),
  inpAirRate: $('inpAirRate'),
  lblTermTag: $('lblTermTag'),
  kpiUnitUsd: $('kpiUnitUsd'),
  kpiUnitRmb: $('kpiUnitRmb'),
  kpiTotalUsd: $('kpiTotalUsd'),
  kpiProfitRmb: $('kpiProfitRmb'),
  kpiLogistics: $('kpiLogistics'),
  kpiWeightCbm: $('kpiWeightCbm'),
  tierTbody: $('tierTbody'),
  copyBox: $('copyBox'),
  btnCopyText: $('btnCopyText'),
  btnExportPdf: $('btnExportPdf'),
  btnExportPdfTop: $('btnExportPdfTop'),
  btnExportShopify: $('btnExportShopify'),
  btnDownloadN8n: $('btnDownloadN8n'),
  btnDownloadN8nTop: $('btnDownloadN8nTop'),
  toast: $('toast'),
};

let activeCopyTab = 'email';
let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2600);
}

// Mount Real 3D WebGL Optical K9 Crystal Stage
const stage = new Crystal3DStage(els.threeContainer);

function readParams() {
  return {
    shape: els.selShape.value,
    craft: els.selCraft.value,
    scene: els.selScene.value,
    led: els.selLed.value,
    line1: els.inpLine1.value,
    line2: els.inpLine2.value,
    line3: els.inpLine3.value,
    fontFamily: els.selFont.value,
    logoScale: Number(els.rngLogoScale.value),
    logoOffsetY: Number(els.rngLogoY.value),
    factoryName: els.inpFactoryName.value,
    buyerName: els.inpBuyerName.value,
    qty: Number(els.inpQty.value) || 200,
    term: els.selTerm.value,
    box: els.selBox.value,
    blankRmb: Number(els.inpBlankRmb.value) || 0,
    craftRmb: Number(els.inpCraftRmb.value) || 0,
    boxRmb: Number(els.inpBoxRmb.value) || 0,
    targetMarginPct: Number(els.inpMargin.value) || 35,
    weightKg: Number(els.inpWeightKg.value) || 1.1,
    exchangeRate: Number(els.inpRate.value) || 7.22,
    seaRateRmbPerKg: Number(els.inpSeaRate.value) || 14,
    airRateRmbPerKg: Number(els.inpAirRate.value) || 46,
  };
}

function renderCopy(params, quote) {
  const shape = SHAPE_SPECS[params.shape];
  const craft = CRAFT_SPECS[params.craft];
  const box = BOX_SPECS[params.box];
  const termText = quote.term.replace('_', ' ');

  if (activeCopyTab === 'email') {
    els.copyBox.textContent =
`Subject: Formal Quotation & 3D Digital Proof — ${shape.enName} (${quote.qty} pcs)

Dear ${params.buyerName || 'Purchasing Team'},

Thank you for your inquiry. Please find attached our formal PDF quotation along with the 3D optical K9 crystal proofing render customized with "${params.line1 || 'EXCELLENCE AWARD'}".

• Model / Dimensions: ${shape.enName} (${shape.dimensionsMm})
• Customization: ${craft.enLabel}
• Packaging: ${box.enLabel}
• Quantity & Term: ${quote.qty} pcs | ${termText}
• Unit Price: USD $${quote.selectedUnitUsd.toFixed(2)} / pc (Total: USD $${quote.totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })})
• Master Cartons: ${quote.cartons} ctns | Gross Weight: ${quote.grossWeightKg} kg | Volume: ${quote.totalCbm} CBM
• Sampling & Production: 3 working days physical proof | ${quote.leadDays.replace(/[^\x20-\x7E]/g, '-')} bulk production

Once you confirm the 3D visual proof and send your vector logo (.AI/.EPS/.PDF), we can initiate pre-production sampling immediately.

Best regards,
${params.factoryName || 'Export Sales Team'}`;
  } else if (activeCopyTab === 'shopify') {
    const retail = (quote.ddpAirUnitUsd * 2.4).toFixed(2);
    els.copyBox.textContent =
`[Shopify US/EU Title]
Personalized ${shape.enName} — Custom Company Logo & ${craft.enLabel}

[Suggested DTC Retail Price]
USD $${retail} (Bulk corporate tier starting from $${quote.fobUnitUsd.toFixed(2)}/pc)

[Product Description]
Engineered from flawless optical-grade K9 crystal (${shape.dimensionsMm}) and personalized using precision ${craft.enLabel}, this executive recognition award delivers gallery-grade brilliance on any desk.

✓ Free 3D live proof preview before laser production
✓ Presented in ${box.enLabel}
✓ Express insured delivery across US & Europe`;
  } else {
    els.copyBox.textContent =
`[Alibaba International SEO Title]
18-Year Factory Wholesale Custom Logo ${shape.enName} ${craft.enLabel} Corporate Recognition Trophy Gift Box MOQ ${quote.qty}

[5 Key Selling Points]
1. Direct Optical K9 Crystal Factory: Bubble-free high refractive index (IOR 1.54), hand-polished beveled edges.
2. Fast Digital & Physical Proofing: 3D layout confirmation in hours; physical sample ships in 3 days.
3. Transparent Bulk Pricing: FOB from $${quote.fobUnitUsd.toFixed(2)}/pc; DDP Sea ($${quote.ddpSeaUnitUsd.toFixed(2)}) & Air ($${quote.ddpAirUnitUsd.toFixed(2)}) available.
4. Export-Grade Packaging: ${box.enLabel}, ${shape.pcsPerCarton} pcs/master carton (${quote.totalCbm} CBM for ${quote.qty} pcs).
5. Full Customization: Supports 3D subsurface laser engraving, UV metallic gold, and full-color logo printing.`;
  }
}

function syncAll() {
  const p = readParams();
  const shape = SHAPE_SPECS[p.shape];
  els.skuBadge.textContent = `SKU: ${shape.skuPrefix}-2026`;
  els.lblScaleVal.textContent = `${Math.round(p.logoScale * 100)}%`;

  stage.update({
    shape: p.shape,
    craft: p.craft,
    scene: p.scene,
    led: p.led,
    line1: p.line1,
    line2: p.line2,
    line3: p.line3,
    fontFamily: p.fontFamily,
    logoScale: p.logoScale,
    logoOffsetY: p.logoOffsetY,
  });

  const q = calculateExportQuote(p);
  const termNameMap = { EXW: 'EXW', FOB: 'FOB', DDP_SEA: 'DDP 海派', DDP_AIR: 'DDP 空派' };
  els.lblTermTag.textContent = termNameMap[q.term] || q.term;
  els.kpiUnitUsd.textContent = `$${q.selectedUnitUsd.toFixed(2)}`;
  els.kpiUnitRmb.textContent = `约 ¥${q.selectedUnitRmb.toFixed(2)} / 件 · BOM ¥${q.unitBomRmb.toFixed(1)}`;
  els.kpiTotalUsd.textContent = `$${q.totalUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  els.kpiProfitRmb.textContent = `工厂预估毛利 ¥${q.totalNetProfitRmb.toLocaleString('zh-CN')}`;
  els.kpiLogistics.textContent = `${q.cartons} 箱`;
  els.kpiWeightCbm.textContent = `${q.grossWeightKg} kg · ${q.totalCbm} CBM`;

  const tiers = buildTierMatrix(p, [50, 200, 500, 1000]);
  els.tierTbody.innerHTML = tiers
    .map((t) => {
      const isClose = Math.abs(t.qty - p.qty) < 50;
      return `
        <tr class="${isClose ? 'active-tier' : ''}">
          <td>${t.qty} pcs</td>
          <td class="num">$${t.exwUnitUsd.toFixed(2)}</td>
          <td class="num">$${t.fobUnitUsd.toFixed(2)}</td>
          <td class="num">$${t.ddpSeaUnitUsd.toFixed(2)}</td>
          <td class="num">$${t.ddpAirUnitUsd.toFixed(2)}</td>
          <td class="num">${t.cartons} 箱 / ${t.totalCbm}</td>
        </tr>
      `;
    })
    .join('');

  renderCopy(p, q);
}

// Preset defaults auto-fill BOM when shape/craft/box changes
els.selShape.addEventListener('change', () => {
  const sp = SHAPE_SPECS[els.selShape.value];
  if (sp) {
    els.inpBlankRmb.value = sp.defaultBlankRmb;
    els.inpWeightKg.value = sp.defaultWeightKg;
  }
  syncAll();
});

els.selCraft.addEventListener('change', () => {
  const cp = CRAFT_SPECS[els.selCraft.value];
  if (cp) els.inpCraftRmb.value = cp.defaultRmb;
  syncAll();
});

els.selBox.addEventListener('change', () => {
  const bp = BOX_SPECS[els.selBox.value];
  if (bp) els.inpBoxRmb.value = bp.defaultRmb;
  syncAll();
});

// Live reactive bindings
[
  els.selScene, els.selLed, els.inpLine1, els.inpLine2, els.inpLine3,
  els.selFont, els.rngLogoScale, els.rngLogoY, els.inpFactoryName,
  els.inpBuyerName, els.inpQty, els.selTerm, els.inpBlankRmb, els.inpCraftRmb,
  els.inpBoxRmb, els.inpMargin, els.inpWeightKg, els.inpRate, els.inpSeaRate, els.inpAirRate,
].forEach((el) => {
  el.addEventListener('input', syncAll);
  el.addEventListener('change', syncAll);
});

// Logo upload
els.inpLogo.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    stage.setLogoImage(img);
    showToast('已将客户 Logo 实时内嵌渲染至 3D K9 水晶内部');
  };
  img.src = URL.createObjectURL(file);
});

// Camera preset pills
document.querySelectorAll('.cam-btn[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => {
    stage.setCameraPreset(btn.dataset.cam);
    els.btnToggleSpin.textContent = '自动旋转：关';
    els.btnToggleSpin.classList.remove('active-toggle');
  });
});

els.btnToggleSpin.addEventListener('click', () => {
  const next = !stage.autoRotate;
  stage.setAutoRotate(next);
  els.btnToggleSpin.textContent = next ? '自动旋转：开' : '自动旋转：关';
  els.btnToggleSpin.classList.toggle('active-toggle', next);
});

function triggerDownloadUrl(dataUrl, name) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

els.btnSnapSingle.addEventListener('click', () => {
  const p = readParams();
  triggerDownloadUrl(stage.captureDataUrl(), `CrystalCraft_${p.shape}_3D_Render.png`);
  showToast('高清 3D 水晶主图 PNG 已导出');
});

els.btnCapturePack.addEventListener('click', () => {
  const p = readParams();
  const shots = [
    ['front', `CrystalCraft_${p.shape}_01_Front.png`],
    ['left', `CrystalCraft_${p.shape}_02_Left45.png`],
    ['right', `CrystalCraft_${p.shape}_03_Right45.png`],
  ];
  shots.forEach(([cam, fname], idx) => {
    setTimeout(() => {
      stage.setCameraPreset(cam);
      triggerDownloadUrl(stage.captureDataUrl(), fname);
    }, idx * 240);
  });
  showToast('已自动切换三视角并导出 3 张电商高清主图 PNG');
});

// Formal PDF Quotation export (embeds current 3D render!)
async function handlePdfExport() {
  const p = readParams();
  const q = calculateExportQuote(p);
  stage.setCameraPreset('front');
  const snap = stage.captureDataUrl();
  await exportFormalQuotationPdf(p, q, snap);
  showToast('正式英文报价单 PDF（已嵌入 3D 渲染效果图）导出成功');
}
els.btnExportPdf.addEventListener('click', handlePdfExport);
els.btnExportPdfTop.addEventListener('click', handlePdfExport);

els.btnExportShopify.addEventListener('click', () => {
  const p = readParams();
  exportShopifyCsv(p, calculateExportQuote(p));
  showToast('Shopify 后台标准商品 CSV 已导出');
});

function handleN8nExport() {
  exportN8nWorkflowJson(readParams());
  showToast('可导入 n8n 的外贸询盘自动化工作流 JSON 已下载');
}
els.btnDownloadN8n.addEventListener('click', handleN8nExport);
els.btnDownloadN8nTop.addEventListener('click', handleN8nExport);

// Copy tabs
document.querySelectorAll('.seg-btn[data-copy]').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeCopyTab = btn.dataset.copy;
    document.querySelectorAll('.seg-btn[data-copy]').forEach((b) => b.classList.toggle('active', b === btn));
    const p = readParams();
    renderCopy(p, calculateExportQuote(p));
  });
});

els.btnCopyText.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(els.copyBox.textContent);
    showToast('已复制到剪贴板');
  } catch {
    showToast('请手动选中文本框内容复制');
  }
});

syncAll();
