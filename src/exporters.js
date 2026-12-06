import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { BOX_SPECS, CRAFT_SPECS, SHAPE_SPECS, buildTierMatrix } from './pricing.js';

function dataUrlToBytes(dataUrl) {
  const b64 = dataUrl.split(',')[1];
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * 1. Generate real Formal Commercial B2B Quotation PDF (embeds live 3D WebGL crystal render!)
 */
export async function exportFormalQuotationPdf(params, quote, mockupDataUrl) {
  const shape = SHAPE_SPECS[params.shape] || SHAPE_SPECS.tower;
  const craft = CRAFT_SPECS[params.craft] || CRAFT_SPECS.laser;
  const box = BOX_SPECS[params.box] || BOX_SPECS.silk;
  const tiers = buildTierMatrix(params, [50, 200, 500, 1000]);

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const ink = rgb(0.07, 0.09, 0.15);
  const muted = rgb(0.39, 0.45, 0.55);
  const brand = rgb(0.11, 0.31, 0.85);
  const border = rgb(0.86, 0.88, 0.91);
  const lightBg = rgb(0.97, 0.98, 0.99);

  // Header strip
  page.drawRectangle({ x: 0, y: 760, width: 595.28, height: 82, color: rgb(0.97, 0.97, 0.96) });
  page.drawLine({ start: { x: 0, y: 760 }, end: { x: 595.28, y: 760 }, thickness: 1, color: border });

  const factoryName = (params.factoryName || 'ZHEJIANG OPTICAL CRYSTAL ARTS CO., LTD.').replace(/[^\x20-\x7E]/g, '') || 'ZHEJIANG CRYSTAL CRAFTS FACTORY';
  const buyerName = (params.buyerName || 'ACME CORPORATE GIFTING INC.').replace(/[^\x20-\x7E]/g, '') || 'VALUED BUYER';
  const today = new Date().toISOString().slice(0, 10);
  const quoteNo = `QT-${today.replace(/-/g, '')}-${String(quote.qty).padStart(4, '0')}`;

  page.drawText(factoryName.slice(0, 48), { x: 42, y: 805, size: 14, font: fontBold, color: ink });
  page.drawText('18-Year Direct Optical K9 Crystal Gift Manufacturer | ISO9001 Audited', { x: 42, y: 786, size: 9, font, color: muted });
  page.drawText('COMMERCIAL QUOTATION', { x: 396, y: 806, size: 12, font: fontBold, color: brand });
  page.drawText(`Quote No: ${quoteNo}`, { x: 396, y: 790, size: 9, font, color: ink });
  page.drawText(`Date: ${today} (Valid 15 Days)`, { x: 396, y: 776, size: 9, font, color: muted });

  // Buyer & Summary Metadata
  page.drawText('PREPARED FOR:', { x: 42, y: 734, size: 8, font: fontBold, color: muted });
  page.drawText(buyerName.slice(0, 44), { x: 42, y: 718, size: 11, font: fontBold, color: ink });
  page.drawText(`Custom Engraving: ${(params.line1 || 'EXCELLENCE AWARD').replace(/[^\x20-\x7E]/g, '').slice(0, 36)}`, { x: 42, y: 702, size: 9, font, color: muted });
  page.drawText(`Trade Term: ${quote.term.replace('_', ' ')}   |   Order Qty: ${quote.qty} pcs`, { x: 42, y: 686, size: 9, font, color: ink });

  // Embed live 3D crystal render image on right
  if (mockupDataUrl) {
    const pngBytes = dataUrlToBytes(mockupDataUrl);
    const pngImg = await pdf.embedPng(pngBytes);
    const boxW = 240, boxH = 165;
    const scale = Math.min(boxW / pngImg.width, boxH / pngImg.height);
    const dw = pngImg.width * scale;
    const dh = pngImg.height * scale;
    page.drawRectangle({ x: 312, y: 560, width: 242, height: 180, color: lightBg, borderColor: border, borderWidth: 1 });
    page.drawImage(pngImg, { x: 312 + (242 - dw) / 2, y: 560 + (180 - dh) / 2, width: dw, height: dh });
    page.drawText('3D Digital Proofing Preview', { x: 376, y: 547, size: 8, font, color: muted });
  }

  // Left Product Specification Box
  page.drawText('PRODUCT SPECIFICATION', { x: 42, y: 656, size: 9, font: fontBold, color: brand });
  const specs = [
    ['SKU / Model', `${shape.skuPrefix}-2026`],
    ['Product Name', shape.enName],
    ['Material', 'Optical Grade K9 Crystal (Lead-Free)'],
    ['Dimensions', shape.dimensionsMm],
    ['Craftsmanship', craft.enLabel],
    ['Packaging', box.enLabel],
    ['Gross Weight', `${quote.grossWeightKg} kg (${quote.cartons} ctns / ${quote.totalCbm} CBM)`],
  ];
  let sy = 638;
  for (const [k, v] of specs) {
    page.drawText(`${k}:`, { x: 42, y: sy, size: 8.5, font: fontBold, color: muted });
    page.drawText(v.slice(0, 34), { x: 118, y: sy, size: 8.5, font, color: ink });
    sy -= 14;
  }

  // Selected Order Summary Highlight Box
  page.drawRectangle({ x: 42, y: 468, width: 512, height: 58, color: rgb(0.94, 0.96, 1), borderColor: rgb(0.75, 0.85, 0.99), borderWidth: 1 });
  page.drawText('SELECTED ORDER SUMMARY', { x: 56, y: 508, size: 8.5, font: fontBold, color: brand });
  page.drawText(`Quantity: ${quote.qty} pcs (${quote.term.replace('_', ' ')})`, { x: 56, y: 486, size: 11, font: fontBold, color: ink });
  page.drawText(`Unit Price: USD $${quote.selectedUnitUsd.toFixed(2)}`, { x: 260, y: 486, size: 11, font: fontBold, color: ink });
  page.drawText(`Total: USD $${quote.totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, { x: 405, y: 486, size: 12, font: fontBold, color: brand });

  // Multi-Tier MOQ Table
  page.drawText('VOLUME TIER PRICE BREAKS (USD / PC)', { x: 42, y: 438, size: 9.5, font: fontBold, color: ink });
  const headers = ['MOQ Tier', 'EXW Factory', 'FOB Ningbo', 'DDP Sea (US/EU)', 'DDP Air (US/EU)', 'Cartons / CBM'];
  const colX = [42, 122, 206, 294, 396, 482];
  page.drawRectangle({ x: 42, y: 410, width: 512, height: 22, color: lightBg, borderColor: border, borderWidth: 0.7 });
  headers.forEach((h, i) => {
    page.drawText(h, { x: colX[i] + 4, y: 417, size: 8.5, font: fontBold, color: muted });
  });

  let ty = 392;
  for (const t of tiers) {
    const rowVals = [
      `${t.qty} pcs`,
      `$${t.exwUnitUsd.toFixed(2)}`,
      `$${t.fobUnitUsd.toFixed(2)}`,
      `$${t.ddpSeaUnitUsd.toFixed(2)}`,
      `$${t.ddpAirUnitUsd.toFixed(2)}`,
      `${t.cartons} / ${t.totalCbm}`,
    ];
    rowVals.forEach((val, i) => {
      page.drawText(val, { x: colX[i] + 4, y: ty, size: 9, font: i === 0 ? fontBold : font, color: ink });
    });
    page.drawLine({ start: { x: 42, y: ty - 7 }, end: { x: 554, y: ty - 7 }, thickness: 0.5, color: border });
    ty -= 24;
  }

  // Commercial Terms
  page.drawText('COMMERCIAL TERMS & PRODUCTION SCHEDULE', { x: 42, y: 266, size: 9.5, font: fontBold, color: ink });
  const terms = [
    '1. Pre-Production Sample: 3 working days upon vector logo (.AI/.EPS/.PDF) confirmation. Sample fee credited toward bulk order.',
    `2. Mass Production Lead Time: ${quote.leadDays.replace(/[^\x20-\x7E]/g, '-')} working days after sample approval and deposit receipt.`,
    '3. Payment Terms: T/T 30% deposit before production, 70% balance against copy of B/L or prior to air dispatch.',
    '4. Packaging & QC: Individual gift box + shockproof export master carton (drop-tested, <0.1% breakage rate).',
    '5. Customization: Free logo engraving layout adjustments up to 3 rounds before laser production.',
  ];
  let termY = 246;
  for (const line of terms) {
    page.drawText(line, { x: 42, y: termY, size: 8.5, font, color: muted });
    termY -= 16;
  }

  page.drawLine({ start: { x: 42, y: 74 }, end: { x: 554, y: 74 }, thickness: 0.7, color: border });
  page.drawText('Generated by CrystalCraft Studio | Automated B2B Export Quoting & 3D Proofing Engine', { x: 42, y: 56, size: 8, font, color: muted });

  const bytes = await pdf.save();
  downloadBlob(new Blob([bytes], { type: 'application/pdf' }), `${quoteNo}_Crystal_Quotation.pdf`);
}

/**
 * 2. Export real Shopify Admin-importable Product CSV
 */
export function exportShopifyCsv(params, quote) {
  const shape = SHAPE_SPECS[params.shape] || SHAPE_SPECS.tower;
  const craft = CRAFT_SPECS[params.craft] || CRAFT_SPECS.laser;
  const box = BOX_SPECS[params.box] || BOX_SPECS.silk;

  const handle = `${shape.skuPrefix.toLowerCase()}-custom-crystal-award`;
  const title = `Personalized ${shape.enName} - Custom Logo & ${craft.enLabel}`;
  const bodyHtml = `<p>Hand-polished from optical-grade lead-free K9 crystal (${shape.dimensionsMm}), customized with precision <strong>${craft.enLabel}</strong>.</p><ul><li>Includes ${box.enLabel}</li><li>Free 24H digital 3D proofing before production</li><li>Factory-direct bulk pricing from $${quote.fobUnitUsd.toFixed(2)}/unit</li></ul>`;
  const retailPrice = (quote.ddpAirUnitUsd * 2.4).toFixed(2);
  const grams = Math.round((Number(params.weightKg) || shape.defaultWeightKg) * 1000);

  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const headers = [
    'Handle', 'Title', 'Body (HTML)', 'Vendor', 'Product Category', 'Type', 'Tags',
    'Published', 'Option1 Name', 'Option1 Value', 'Variant SKU', 'Variant Grams',
    'Variant Inventory Policy', 'Variant Fulfillment Service', 'Variant Price', 'Status',
  ];
  const row = [
    handle, title, bodyHtml, 'CrystalCraft Factory Direct', 'Arts & Entertainment > Trophies & Awards',
    'Corporate Crystal Award', 'custom crystal award, k9 crystal trophy, laser engraved gift, corporate gifting',
    'TRUE', 'Craft Style', craft.enLabel, `${shape.skuPrefix}-${params.craft.toUpperCase()}`,
    grams, 'continue', 'manual', retailPrice, 'active',
  ];

  const csv = '\uFEFF' + headers.map(esc).join(',') + '\n' + row.map(esc).join(',') + '\n';
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `shopify_import_${shape.skuPrefix}.csv`);
}

/**
 * 3. Export real, importable n8n Workflow JSON (Webhook -> BOM Quote Calc -> OpenAI Copy -> DingTalk Alert)
 */
export function exportN8nWorkflowJson(params) {
  const workflow = {
    name: 'Crystal_Factory_AI_Inquiry_Quote_And_DingTalk_Flow',
    nodes: [
      {
        parameters: { httpMethod: 'POST', path: 'crystal-inquiry', responseMode: 'lastNode' },
        id: 'node-webhook-1',
        name: '1. Independent Site Inquiry Webhook',
        type: 'n8n-nodes-base.webhook',
        typeVersion: 2,
        position: [220, 300],
      },
      {
        parameters: {
          jsCode: `// Transparent BOM & Incoterms Export Calculator\nconst item = $input.first().json;\nconst qty = Number(item.qty || 200);\nconst blankRmb = ${Number(params.blankRmb) || 42};\nconst craftRmb = ${Number(params.craftRmb) || 9};\nconst boxRmb = ${Number(params.boxRmb) || 14};\nconst rate = ${Number(params.exchangeRate) || 7.22};\nconst margin = ${(Number(params.targetMarginPct) || 35) / 100};\nconst discount = qty >= 1000 ? 0.84 : qty >= 500 ? 0.89 : qty >= 200 ? 0.94 : 1.0;\nconst bom = (blankRmb + craftRmb + boxRmb) * discount;\nconst fobUsd = Number(((bom / (1 - margin) + 1450 / qty) / rate).toFixed(2));\nreturn [{ json: { ...item, qty, fobUsd, totalUsd: Number((fobUsd * qty).toFixed(2)) } }];`,
        },
        id: 'node-code-2',
        name: '2. Factory BOM & FOB Calculator',
        type: 'n8n-nodes-base.code',
        typeVersion: 2,
        position: [480, 300],
      },
      {
        parameters: {
          method: 'POST',
          url: 'https://api.openai.com/v1/chat/completions',
          sendHeaders: true,
          headerParameters: {
            parameters: [{ name: 'Authorization', value: 'Bearer {{$env.OPENAI_API_KEY}}' }],
          },
          sendBody: true,
          specifyBody: 'json',
          jsonBody: '={"model":"gpt-4o-mini","messages":[{"role":"system","content":"You are an export sales manager at an 18-year K9 crystal gift factory. Write a concise formal English quotation email."},{"role":"user","content":"Buyer: {{$json.buyerName}}, Qty: {{$json.qty}}, FOB Unit Price: ${{$json.fobUsd}}, Total: ${{$json.totalUsd}}, Engraving: {{$json.engravingText}}"}]}',
        },
        id: 'node-llm-3',
        name: '3. AI Formal English Quote Email',
        type: 'n8n-nodes-base.httpRequest',
        typeVersion: 4.2,
        position: [740, 220],
      },
      {
        parameters: {
          method: 'POST',
          url: 'https://oapi.dingtalk.com/robot/send?access_token={{$env.DINGTALK_TOKEN}}',
          sendBody: true,
          specifyBody: 'json',
          jsonBody: '={"msgtype":"markdown","markdown":{"title":"新欧美水晶询盘预警","text":"### 新询盘待跟进\\n- 客户：{{$json.buyerName}}\\n- 数量：{{$json.qty}} pcs\\n- 核算 FOB 单价：${{$json.fobUsd}}\\n- 预估总额：${{$json.totalUsd}}"}}',
        },
        id: 'node-dingtalk-4',
        name: '4. DingTalk Sales Alert Webhook',
        type: 'n8n-nodes-base.httpRequest',
        typeVersion: 4.2,
        position: [740, 400],
      },
    ],
    connections: {
      '1. Independent Site Inquiry Webhook': {
        main: [[{ node: '2. Factory BOM & FOB Calculator', type: 'main', index: 0 }]],
      },
      '2. Factory BOM & FOB Calculator': {
        main: [[
          { node: '3. AI Formal English Quote Email', type: 'main', index: 0 },
          { node: '4. DingTalk Sales Alert Webhook', type: 'main', index: 0 },
        ]],
      },
    },
    active: false,
    settings: { executionOrder: 'v1' },
  };

  downloadBlob(
    new Blob([JSON.stringify(workflow, null, 2)], { type: 'application/json' }),
    'crystal-factory-automation-n8n.json'
  );
}
