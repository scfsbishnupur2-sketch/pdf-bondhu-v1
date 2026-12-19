/* ONEORA Stage 4 Calculator Report Worker (JPG + PDF)
 * Strict ES2017 — runs off the main thread for smooth WebView / browser UI.
 */
'use strict';

var pdfLibLoaded = false;

function toAsciiSafe(str) {
  return String(str == null ? '' : str)
    .replace(/\u20B9/g, 'Rs.')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || '-';
}

function getThemePalette(theme) {
  if (theme === 'emerald') {
    return {
      gradA: '#0F766E',
      gradB: '#10B981',
      pdfBanner: [0.06, 0.46, 0.43],
      accent: '#059669'
    };
  }
  if (theme === 'amber') {
    return {
      gradA: '#B45309',
      gradB: '#F59E0B',
      pdfBanner: [0.71, 0.33, 0.04],
      accent: '#D97706'
    };
  }
  if (theme === 'blue') {
    return {
      gradA: '#2563EB',
      gradB: '#5B3FD0',
      pdfBanner: [0.15, 0.39, 0.92],
      accent: '#2563EB'
    };
  }
  return {
    gradA: '#5B3FD0',
    gradB: '#9333EA',
    pdfBanner: [0.36, 0.25, 0.82],
    accent: '#5B3FD0'
  };
}

function getToneColors(tone) {
  if (tone === 'rose') return { bg: '#FFE8EC', text: '#881337', sub: '#9F1239' };
  if (tone === 'mint') return { bg: '#DCFCE7', text: '#14532D', sub: '#15803D' };
  if (tone === 'cream') return { bg: '#FEF3C7', text: '#78350F', sub: '#92400E' };
  if (tone === 'sky') return { bg: '#E0F2FE', text: '#0C4A6E', sub: '#0369A1' };
  return { bg: '#EFE9FF', text: '#3B2396', sub: '#5B3FD0' };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  var radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawJpgReportToCanvas(report) {
  var W = 1080;
  var pad = 48;
  var cards = Array.isArray(report.cards) ? report.cards : [];
  var cardRows = Math.ceil(cards.length / 2);
  var hasDonut = Boolean(report.donut);
  var hasCompare = Array.isArray(report.compareTenures) && report.compareTenures.length === 3;
  var previewRows = Array.isArray(report.scheduleRows) ? report.scheduleRows.slice(0, 6) : [];
  var hasSchedule = previewRows.length > 0;
  var hasNote = Boolean(report.noteText);

  var totalH = 48 + 310 + 28; // top pad + hero + gap
  if (hasDonut) totalH += 270 + 24;
  if (cardRows > 0) totalH += cardRows * 124 + Math.max(0, cardRows - 1) * 16 + 24;
  if (hasNote) totalH += 76 + 20;
  if (hasCompare) totalH += 250 + 24;
  if (hasSchedule) totalH += 108 + previewRows.length * 46 + 24;
  totalH += 76; // bottom watermark

  var canvas = new OffscreenCanvas(W, totalH);
  var ctx = canvas.getContext('2d');
  var pal = getThemePalette(report.theme);

  // Soft Pastel Cream Canvas Backdrop
  ctx.fillStyle = '#FFF9F2';
  ctx.fillRect(0, 0, W, totalH);

  var y = 48;
  var innerW = W - pad * 2;

  // 1. Gradient Hero Banner
  var grad = ctx.createLinearGradient(pad, y, pad + innerW, y + 310);
  grad.addColorStop(0, pal.gradA);
  grad.addColorStop(1, pal.gradB);
  drawRoundedRect(ctx, pad, y, innerW, 310, 36);
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle decorative highlight circle
  ctx.save();
  drawRoundedRect(ctx, pad, y, innerW, 310, 36);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.arc(pad + innerW - 60, y + 60, 170, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(report.badgeText || 'FINANCIAL REPORT').toUpperCase(), pad + 38, y + 52);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(report.dateText || ''), pad + innerW - 38, y + 52);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(report.title || 'Calculation Report').slice(0, 44), pad + 38, y + 98);

  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(report.subtitle || '').slice(0, 62), pad + 38, y + 134);

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '700 19px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(report.heroLabel || 'RESULT').toUpperCase(), pad + 38, y + 190);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 64px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(report.heroValue || ''), pad + 38, y + 258);

  if (report.heroSubValue) {
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(report.heroSubValue), pad + innerW - 38, y + 256);
    ctx.textAlign = 'left';
  }

  y += 338;

  // 2. Donut Chart Card
  if (hasDonut) {
    var d = report.donut;
    drawRoundedRect(ctx, pad, y, innerW, 270, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(43,34,54,0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#2B2236';
    ctx.font = '800 23px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(d.title || 'Breakdown'), pad + 34, y + 46);

    var cx = pad + 145;
    var cy = y + 162;
    var rad = 74;
    var lineW = 28;
    var leftPct = Math.max(0, Math.min(100, Number(d.leftPct || 0)));
    var splitAngle = (leftPct / 100) * Math.PI * 2;

    // Right slice full circle base
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.strokeStyle = d.rightColor || '#E11D48';
    ctx.lineWidth = lineW;
    ctx.stroke();

    // Left slice arc
    if (leftPct > 0.2) {
      ctx.beginPath();
      ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + splitAngle);
      ctx.strokeStyle = d.leftColor || '#5B3FD0';
      ctx.lineWidth = lineW;
      ctx.lineCap = leftPct < 99.5 ? 'round' : 'butt';
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#2B2236';
    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(Math.round(leftPct) + '%', cx, cy + 8);
    ctx.fillStyle = '#6B5E7B';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(d.centerSub || 'Ratio').slice(0, 14), cx, cy + 30);
    ctx.textAlign = 'left';

    // Legend Rows
    var lx = pad + 290;
    // Left dot & label
    ctx.fillStyle = d.leftColor || '#5B3FD0';
    ctx.beginPath();
    ctx.arc(lx + 10, y + 114, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5C506B';
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(d.leftLabel || '') + ' (' + leftPct.toFixed(1) + '%)', lx + 32, y + 121);
    ctx.fillStyle = '#2B2236';
    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(d.leftValue || ''), lx + 32, y + 156);

    // Right dot & label
    var rightPct = Math.max(0, 100 - leftPct);
    ctx.fillStyle = d.rightColor || '#E11D48';
    ctx.beginPath();
    ctx.arc(lx + 10, y + 196, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5C506B';
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(d.rightLabel || '') + ' (' + rightPct.toFixed(1) + '%)', lx + 32, y + 203);
    ctx.fillStyle = '#2B2236';
    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(d.rightValue || ''), lx + 32, y + 238);

    y += 294;
  }

  // 3. Summary Metric Cards (2-column grid)
  if (cards.length > 0) {
    var colGap = 18;
    var rowGap = 16;
    var cardW = (innerW - colGap) / 2;
    var cardH = 124;

    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var col = i % 2;
      var row = Math.floor(i / 2);
      var spanFull = (i === cards.length - 1 && cards.length % 2 === 1);
      var cw = spanFull ? innerW : cardW;
      var cxCard = pad + col * (cardW + colGap);
      var cyCard = y + row * (cardH + rowGap);
      var tc = getToneColors(c.tone);

      drawRoundedRect(ctx, cxCard, cyCard, cw, cardH, 24);
      ctx.fillStyle = tc.bg;
      ctx.fill();

      ctx.fillStyle = tc.sub;
      ctx.font = '700 19px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(c.label || '').slice(0, 32), cxCard + 26, cyCard + 44);

      ctx.fillStyle = tc.text;
      ctx.font = '800 32px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(c.value || '').slice(0, 32), cxCard + 26, cyCard + 92);
    }
    y += cardRows * cardH + Math.max(0, cardRows - 1) * rowGap + 24;
  }

  // 4. Optional Highlight Note
  if (hasNote) {
    drawRoundedRect(ctx, pad, y, innerW, 76, 20);
    ctx.fillStyle = '#DCFCE7';
    ctx.fill();
    ctx.fillStyle = '#14532D';
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(report.noteText).slice(0, 74), pad + 26, y + 45);
    y += 96;
  }

  // 5. Compare Tenure Card (EMI 3 Tenures Side-by-Side)
  if (hasCompare) {
    drawRoundedRect(ctx, pad, y, innerW, 250, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(43,34,54,0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#2B2236';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('Compare Tenure (3 Tenures Side by Side)', pad + 30, y + 44);

    var cmpGap = 14;
    var cmpW = (innerW - 60 - cmpGap * 2) / 3;
    for (var k = 0; k < 3; k++) {
      var item = report.compareTenures[k];
      var bx = pad + 30 + k * (cmpW + cmpGap);
      var by = y + 66;
      drawRoundedRect(ctx, bx, by, cmpW, 158, 20);
      ctx.fillStyle = item.active ? '#EFE9FF' : '#F8F5FC';
      ctx.fill();
      if (item.active) {
        ctx.strokeStyle = '#5B3FD0';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.fillStyle = item.active ? '#5B3FD0' : '#5C506B';
      ctx.font = '800 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(item.label || ''), bx + 18, by + 34);

      ctx.fillStyle = '#2B2236';
      ctx.font = '800 28px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(item.emi || ''), bx + 18, by + 74);

      ctx.fillStyle = '#6B5E7B';
      ctx.font = '600 16px system-ui, -apple-system, sans-serif';
      ctx.fillText('Int: ' + String(item.interest || ''), bx + 18, by + 108);
      ctx.fillText('Tot: ' + String(item.total || ''), bx + 18, by + 134);
    }
    y += 274;
  }

  // 6. Schedule Preview Card
  if (hasSchedule) {
    var schedH = 108 + previewRows.length * 46;
    drawRoundedRect(ctx, pad, y, innerW, schedH, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(43,34,54,0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#2B2236';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(report.scheduleTitle || 'Breakdown Schedule'), pad + 30, y + 42);

    var hdrs = report.scheduleHeaders || ['Item', 'Col 2', 'Col 3', 'Col 4'];
    var colsCount = hdrs.length;
    var tableLeft = pad + 30;
    var tableW = innerW - 60;
    var rowY = y + 82;

    ctx.fillStyle = '#6B5E7B';
    ctx.font = '800 17px system-ui, -apple-system, sans-serif';
    for (var hIdx = 0; hIdx < colsCount; hIdx++) {
      var hx = tableLeft + (hIdx === 0 ? 0 : (tableW * hIdx) / (colsCount - 1));
      ctx.textAlign = hIdx === 0 ? 'left' : 'right';
      ctx.fillText(String(hdrs[hIdx]), hIdx === 0 ? hx : hx, rowY);
    }
    ctx.textAlign = 'left';

    for (var rIdx = 0; rIdx < previewRows.length; rIdx++) {
      var ry = rowY + 42 + rIdx * 46;
      ctx.strokeStyle = 'rgba(43,34,54,0.07)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tableLeft, ry - 28);
      ctx.lineTo(tableLeft + tableW, ry - 28);
      ctx.stroke();

      var rData = previewRows[rIdx];
      ctx.font = '700 18px system-ui, -apple-system, sans-serif';
      for (var cIdx = 0; cIdx < colsCount; cIdx++) {
        var cxCell = tableLeft + (cIdx === 0 ? 0 : (tableW * cIdx) / (colsCount - 1));
        ctx.textAlign = cIdx === 0 ? 'left' : 'right';
        ctx.fillStyle = cIdx === 0 ? '#2B2236' : (cIdx === colsCount - 1 ? '#5B3FD0' : '#4C3F5E');
        ctx.fillText(String(rData[cIdx] != null ? rData[cIdx] : ''), cxCell, ry);
      }
    }
    ctx.textAlign = 'left';
    y += schedH + 24;
  }

  // 7. Subtle Small ONEORA Brand Watermark at Bottom
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7D7090';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('ONEORA  ·  100% Offline Report', W / 2, totalH - 30);
  ctx.textAlign = 'left';

  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.93 });
}

function ensurePdfLibInWorker() {
  if (self.PDFLib) return true;
  if (pdfLibLoaded) return Boolean(self.PDFLib);
  pdfLibLoaded = true;
  try {
    importScripts('./vendor/pdf-lib.min.js');
  } catch (e) {}
  return Boolean(self.PDFLib);
}

function buildPdfReportBytes(report) {
  if (!ensurePdfLibInWorker()) {
    return Promise.reject(new Error('PDF_WORKER_UNAVAILABLE'));
  }
  var PDFLib = self.PDFLib;
  var PDFDocument = PDFLib.PDFDocument;
  var StandardFonts = PDFLib.StandardFonts;
  var rgb = PDFLib.rgb;
  var pal = getThemePalette(report.theme);

  return PDFDocument.create().then(function (pdfDoc) {
    return Promise.all([
      pdfDoc.embedFont(StandardFonts.Helvetica),
      pdfDoc.embedFont(StandardFonts.HelveticaBold)
    ]).then(function (fonts) {
      var font = fonts[0];
      var bold = fonts[1];
      var W = 595.28;
      var H = 841.89;
      var margin = 40;
      var contentW = W - margin * 2;
      var page = pdfDoc.addPage([W, H]);
      var y = H - 36;

      function drawFooter(pg) {
        pg.drawText('ONEORA  |  100% Offline Financial Calculator Report', {
          x: margin,
          y: 22,
          size: 8.5,
          font: font,
          color: rgb(0.48, 0.44, 0.54)
        });
      }

      // Header Banner
      var bannerH = 112;
      page.drawRectangle({
        x: margin,
        y: y - bannerH,
        width: contentW,
        height: bannerH,
        color: rgb(pal.pdfBanner[0], pal.pdfBanner[1], pal.pdfBanner[2])
      });

      page.drawText(toAsciiSafe(String(report.badgeText || 'FINANCIAL REPORT').toUpperCase()), {
        x: margin + 18,
        y: y - 22,
        size: 9,
        font: bold,
        color: rgb(0.92, 0.92, 1)
      });
      page.drawText(toAsciiSafe(report.dateText || ''), {
        x: margin + contentW - 86,
        y: y - 22,
        size: 9,
        font: font,
        color: rgb(0.92, 0.92, 1)
      });
      page.drawText(toAsciiSafe(report.title || 'Calculation Report'), {
        x: margin + 18,
        y: y - 42,
        size: 16,
        font: bold,
        color: rgb(1, 1, 1)
      });
      page.drawText(toAsciiSafe(report.subtitle || ''), {
        x: margin + 18,
        y: y - 58,
        size: 10,
        font: font,
        color: rgb(0.94, 0.94, 1)
      });
      page.drawText(toAsciiSafe(String(report.heroLabel || 'RESULT').toUpperCase() + ': ' + String(report.heroValue || '')), {
        x: margin + 18,
        y: y - 90,
        size: 18,
        font: bold,
        color: rgb(1, 1, 1)
      });

      y -= bannerH + 18;

      // Donut ratio visual bar + labels
      if (report.donut) {
        var d = report.donut;
        var lp = Math.max(0, Math.min(100, Number(d.leftPct || 0)));
        page.drawText(toAsciiSafe(d.title || 'Breakdown'), {
          x: margin,
          y: y,
          size: 11,
          font: bold,
          color: rgb(0.17, 0.13, 0.21)
        });
        y -= 14;
        page.drawText(toAsciiSafe(d.leftLabel + ': ' + d.leftValue + ' (' + lp.toFixed(1) + '%)   |   ' + d.rightLabel + ': ' + d.rightValue + ' (' + (100 - lp).toFixed(1) + '%)'), {
          x: margin,
          y: y,
          size: 9.5,
          font: font,
          color: rgb(0.32, 0.28, 0.38)
        });
        y -= 12;
        var barWLeft = Math.max(2, contentW * (lp / 100));
        page.drawRectangle({
          x: margin,
          y: y - 8,
          width: barWLeft,
          height: 8,
          color: rgb(pal.pdfBanner[0], pal.pdfBanner[1], pal.pdfBanner[2])
        });
        if (contentW - barWLeft > 1) {
          page.drawRectangle({
            x: margin + barWLeft,
            y: y - 8,
            width: contentW - barWLeft,
            height: 8,
            color: rgb(0.88, 0.24, 0.38)
          });
        }
        y -= 24;
      }

      // Summary Cards (2-column boxes)
      var cards = Array.isArray(report.cards) ? report.cards : [];
      if (cards.length > 0) {
        var boxGap = 10;
        var boxW = (contentW - boxGap) / 2;
        var boxH = 44;
        for (var i = 0; i < cards.length; i++) {
          var c = cards[i];
          var col = i % 2;
          var isOddLast = (i === cards.length - 1 && cards.length % 2 === 1);
          var wNow = isOddLast ? contentW : boxW;
          var xNow = margin + col * (boxW + boxGap);
          page.drawRectangle({
            x: xNow,
            y: y - boxH,
            width: wNow,
            height: boxH,
            color: rgb(0.97, 0.96, 0.99),
            borderColor: rgb(0.88, 0.85, 0.94),
            borderWidth: 0.75
          });
          page.drawText(toAsciiSafe(c.label), {
            x: xNow + 10,
            y: y - 15,
            size: 8.5,
            font: font,
            color: rgb(0.40, 0.35, 0.48)
          });
          page.drawText(toAsciiSafe(c.value), {
            x: xNow + 10,
            y: y - 33,
            size: 12.5,
            font: bold,
            color: rgb(0.17, 0.13, 0.21)
          });
          if (col === 1 || isOddLast) {
            y -= boxH + 8;
          }
        }
        y -= 8;
      }

      if (report.noteText) {
        page.drawRectangle({
          x: margin,
          y: y - 26,
          width: contentW,
          height: 26,
          color: rgb(0.88, 0.98, 0.92)
        });
        page.drawText(toAsciiSafe(report.noteText), {
          x: margin + 10,
          y: y - 17,
          size: 9.5,
          font: bold,
          color: rgb(0.08, 0.36, 0.22)
        });
        y -= 36;
      }

      // Compare Tenure Section (EMI)
      if (Array.isArray(report.compareTenures) && report.compareTenures.length === 3) {
        if (y < 140) {
          drawFooter(page);
          page = pdfDoc.addPage([W, H]);
          y = H - 40;
        }
        page.drawText('Compare Tenure (3 Tenures Side by Side)', {
          x: margin,
          y: y,
          size: 11,
          font: bold,
          color: rgb(0.17, 0.13, 0.21)
        });
        y -= 16;

        var cmpColW = (contentW - 16) / 3;
        for (var k = 0; k < 3; k++) {
          var ct = report.compareTenures[k];
          var cx = margin + k * (cmpColW + 8);
          page.drawRectangle({
            x: cx,
            y: y - 62,
            width: cmpColW,
            height: 62,
            color: ct.active ? rgb(0.93, 0.90, 1) : rgb(0.98, 0.97, 0.99),
            borderColor: ct.active ? rgb(0.36, 0.25, 0.82) : rgb(0.88, 0.85, 0.94),
            borderWidth: ct.active ? 1.2 : 0.7
          });
          page.drawText(toAsciiSafe(ct.label + (ct.active ? ' (Selected)' : '')), {
            x: cx + 8,
            y: y - 14,
            size: 8.5,
            font: bold,
            color: rgb(0.36, 0.25, 0.82)
          });
          page.drawText(toAsciiSafe('EMI: ' + ct.emi), {
            x: cx + 8,
            y: y - 30,
            size: 10.5,
            font: bold,
            color: rgb(0.17, 0.13, 0.21)
          });
          page.drawText(toAsciiSafe('Int: ' + ct.interest), {
            x: cx + 8,
            y: y - 43,
            size: 8,
            font: font,
            color: rgb(0.42, 0.36, 0.48)
          });
          page.drawText(toAsciiSafe('Total: ' + ct.total), {
            x: cx + 8,
            y: y - 55,
            size: 8,
            font: font,
            color: rgb(0.42, 0.36, 0.48)
          });
        }
        y -= 78;
      }

      // Schedule Table
      var schedRows = Array.isArray(report.scheduleRows) ? report.scheduleRows : [];
      var hdrs = Array.isArray(report.scheduleHeaders) ? report.scheduleHeaders : [];
      if (schedRows.length > 0 && hdrs.length > 0) {
        if (y < 120) {
          drawFooter(page);
          page = pdfDoc.addPage([W, H]);
          y = H - 40;
        }
        page.drawText(toAsciiSafe(report.scheduleTitle || 'Schedule'), {
          x: margin,
          y: y,
          size: 11,
          font: bold,
          color: rgb(0.17, 0.13, 0.21)
        });
        y -= 16;

        var colW = contentW / hdrs.length;
        function drawTableHeader() {
          page.drawRectangle({
            x: margin,
            y: y - 18,
            width: contentW,
            height: 18,
            color: rgb(0.93, 0.91, 0.98)
          });
          for (var h = 0; h < hdrs.length; h++) {
            page.drawText(toAsciiSafe(hdrs[h]), {
              x: margin + h * colW + 6,
              y: y - 12,
              size: 8.5,
              font: bold,
              color: rgb(0.24, 0.18, 0.38)
            });
          }
          y -= 22;
        }

        drawTableHeader();
        var maxRows = Math.min(schedRows.length, 360);
        for (var r = 0; r < maxRows; r++) {
          if (y < 48) {
            drawFooter(page);
            page = pdfDoc.addPage([W, H]);
            y = H - 40;
            drawTableHeader();
          }
          var row = schedRows[r];
          if (r % 2 === 1) {
            page.drawRectangle({
              x: margin,
              y: y - 14,
              width: contentW,
              height: 15,
              color: rgb(0.985, 0.98, 0.995)
            });
          }
          for (var c2 = 0; c2 < hdrs.length; c2++) {
            page.drawText(toAsciiSafe(row[c2] != null ? row[c2] : ''), {
              x: margin + c2 * colW + 6,
              y: y - 10,
              size: 8.5,
              font: c2 === 0 ? bold : font,
              color: rgb(0.18, 0.15, 0.24)
            });
          }
          y -= 16;
        }
      }

      drawFooter(page);
      return pdfDoc.save();
    });
  });
}

self.onmessage = function (ev) {
  var msg = ev && ev.data ? ev.data : {};
  var id = msg.id;
  var action = msg.action;
  var report = msg.report || {};

  if (action === 'buildJpg') {
    if (typeof OffscreenCanvas === 'undefined') {
      self.postMessage({ id: id, ok: false, fallbackRequired: true, reason: 'NO_OFFSCREEN_CANVAS' });
      return;
    }
    try {
      drawJpgReportToCanvas(report)
        .then(function (blob) {
          return blob.arrayBuffer();
        })
        .then(function (buf) {
          self.postMessage({ id: id, ok: true, buffer: buf, mimeType: 'image/jpeg' }, [buf]);
        })
        .catch(function (err) {
          self.postMessage({
            id: id,
            ok: false,
            fallbackRequired: true,
            reason: err && err.message ? err.message : 'JPG_WORKER_ERROR'
          });
        });
    } catch (err) {
      self.postMessage({
        id: id,
        ok: false,
        fallbackRequired: true,
        reason: err && err.message ? err.message : 'JPG_WORKER_SYNC_ERROR'
      });
    }
    return;
  }

  if (action === 'buildPdf') {
    buildPdfReportBytes(report)
      .then(function (uint8) {
        var buf = uint8.buffer.slice(uint8.byteOffset, uint8.byteOffset + uint8.byteLength);
        self.postMessage({ id: id, ok: true, buffer: buf, mimeType: 'application/pdf' }, [buf]);
      })
      .catch(function (err) {
        self.postMessage({
          id: id,
          ok: false,
          fallbackRequired: true,
          reason: err && err.message ? err.message : 'PDF_WORKER_ERROR'
        });
      });
  }
};
