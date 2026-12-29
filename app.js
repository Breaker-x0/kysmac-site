/* ============================================================
   Kysmac Technologies — Interactive Behaviour & On-Device Leak Report UI
   ============================================================ */

(function () {
  'use strict';

  // 1. Mobile Navigation Drawer
  const menuBtn = document.getElementById('menuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (menuBtn && mobileDrawer) {
    menuBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Accessible arrow-key helper for any role="tablist"
  function attachTabKeyboard(buttons, onActivate) {
    buttons.forEach((btn, idx) => {
      btn.addEventListener('keydown', (e) => {
        let nextIdx = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % buttons.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + buttons.length) % buttons.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = buttons.length - 1;
        if (nextIdx !== null) {
          e.preventDefault();
          buttons[nextIdx].focus();
          onActivate(buttons[nextIdx]);
        }
      });
    });
  }

  // 2. Hero Product Showcase Tabs
  const tabBtns = Array.from(document.querySelectorAll('[data-tab-target]'));
  const tabPanels = Array.from(document.querySelectorAll('[data-tab-panel]'));
  function activateShowcaseTab(btn) {
    const target = btn.getAttribute('data-tab-target');
    tabBtns.forEach((b) => {
      const isSelected = b === btn;
      b.classList.toggle('active', isSelected);
      b.setAttribute('aria-selected', String(isSelected));
      b.setAttribute('tabindex', isSelected ? '0' : '-1');
    });
    tabPanels.forEach((p) => {
      p.classList.toggle('active', p.getAttribute('data-tab-panel') === target);
    });
  }
  tabBtns.forEach((btn) => btn.addEventListener('click', () => activateShowcaseTab(btn)));
  attachTabKeyboard(tabBtns, activateShowcaseTab);

  // 3. Setup Stepper Tabs
  const stepItems = Array.from(document.querySelectorAll('[data-onboard-step]'));
  const stepViews = Array.from(document.querySelectorAll('[data-onboard-view]'));
  function activateStep(btn) {
    const step = btn.getAttribute('data-onboard-step');
    stepItems.forEach((s) => {
      const active = s === btn;
      s.classList.toggle('active', active);
      s.setAttribute('aria-selected', String(active));
      s.setAttribute('tabindex', active ? '0' : '-1');
    });
    stepViews.forEach((v) => {
      v.style.display = v.getAttribute('data-onboard-view') === step ? 'block' : 'none';
    });
  }
  stepItems.forEach((item) => item.addEventListener('click', () => activateStep(item)));
  attachTabKeyboard(stepItems, activateStep);

  // 4. Interactive Indian Market Session Volatility Panel
  const SESSIONS = {
    open: {
      window: '09:15 – 09:45 IST · NSE Opening Volatility',
      instrument: 'Nifty 50 & Bank Nifty Options / NSE F&O',
      summary:
        'Opening auctions carry wide bid-ask spreads and sudden 30–60 second wicks. Fixed tight stops get triggered quickly. Guard widens your initial stop buffer using live opening ATR and switches to normal trailing once liquidity settles.',
      sl: { label: '1.8× ATR', pct: 82 },
      tp: { label: 'Scaled TP', pct: 70 },
      trail: { label: 'Delayed 3m', pct: 40 },
      volTag: 'HIGH VOLATILITY · SPIKE FILTER ON',
    },
    morning: {
      window: '09:45 – 11:30 IST · Morning Trend Window',
      instrument: 'Nifty 50, Bank Nifty & NSE Intraday Equities',
      summary:
        'Cleanest directional flow and deepest order books. Guard attaches tighter structure-based Auto Stop-Loss, stages partial Auto Take-Profit targets, and trails smoothly behind swing liquidity.',
      sl: { label: '1.1× ATR', pct: 52 },
      tp: { label: '1.8R / 3.0R', pct: 86 },
      trail: { label: 'Active Swing', pct: 78 },
      volTag: 'BALANCED LIQUIDITY · TREND MODE',
    },
    midday: {
      window: '11:30 – 13:30 IST · Mid-Day Lull & Chop',
      instrument: 'Nifty & Bank Nifty Option Buyers / Scalpers',
      summary:
        'Theta decay dominates while range narrows and false breakouts multiply. Guard alerts you to your No-Trade Window or tightens exposure caps and trailing stops to reduce chop losses.',
      sl: { label: '0.8× ATR', pct: 35 },
      tp: { label: 'Quick Book', pct: 48 },
      trail: { label: 'Tight Step', pct: 88 },
      volTag: 'LOW MOMENTUM · CHOP ALERT MODE',
    },
    close: {
      window: '14:30 – 15:30 IST · Closing Hour & Expiry Gamma',
      instrument: 'Weekly / Monthly Index Expiry Contracts',
      summary:
        'Institutional rebalancing and expiry gamma can flip an option premium 40% in two minutes. Guard accelerates trailing steps, prepares hard stop exits, and enforces your daily loss cap alert.',
      sl: { label: '1.4× ATR', pct: 68 },
      tp: { label: 'Auto Lock', pct: 92 },
      trail: { label: 'Fast Gamma', pct: 95 },
      volTag: 'EXPIRY GAMMA · FAST TRAIL ACTIVE',
    },
    mcx: {
      window: '17:00 – 23:30 IST · MCX Evening Session',
      instrument: 'MCX Crude Oil, Natural Gas, Gold & Silver',
      summary:
        'US macro data releases create sharp evening spikes on MCX. Guard shifts to event-aware volatility bands and prepares protective exits when your rupee loss ceiling is hit.',
      sl: { label: '1.6× ATR', pct: 76 },
      tp: { label: 'Event Target', pct: 74 },
      trail: { label: 'Vol-Adjusted', pct: 68 },
      volTag: 'GLOBAL MACRO · EVENT BUFFER ON',
    },
  };

  const sessionBtns = Array.from(document.querySelectorAll('[data-session]'));
  const sessionPanel = document.getElementById('session-detail-panel');
  const sWindow = document.getElementById('sWindow');
  const sInstrument = document.getElementById('sInstrument');
  const sSummary = document.getElementById('sSummary');
  const sVolTag = document.getElementById('sVolTag');
  const barSL = document.getElementById('barSL');
  const barTP = document.getElementById('barTP');
  const barTrail = document.getElementById('barTrail');
  const valSL = document.getElementById('valSL');
  const valTP = document.getElementById('valTP');
  const valTrail = document.getElementById('valTrail');

  function activateSession(btn) {
    const key = btn.getAttribute('data-session');
    const data = SESSIONS[key];
    if (!data) return;
    sessionBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
      b.setAttribute('tabindex', active ? '0' : '-1');
    });
    if (sessionPanel) sessionPanel.setAttribute('aria-labelledby', btn.id);
    if (sWindow) sWindow.textContent = data.window;
    if (sInstrument) sInstrument.textContent = data.instrument;
    if (sSummary) sSummary.textContent = data.summary;
    if (sVolTag) sVolTag.textContent = data.volTag;
    if (barSL) barSL.style.width = data.sl.pct + '%';
    if (barTP) barTP.style.width = data.tp.pct + '%';
    if (barTrail) barTrail.style.width = data.trail.pct + '%';
    if (valSL) valSL.textContent = data.sl.label;
    if (valTP) valTP.textContent = data.tp.label;
    if (valTrail) valTrail.textContent = data.trail.label;
  }
  sessionBtns.forEach((btn) => btn.addEventListener('click', () => activateSession(btn)));
  attachTabKeyboard(sessionBtns, activateSession);

  // 5. FAQ Accordion
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    const btn = item.querySelector('.faq-q');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      faqItems.forEach((i) => {
        i.classList.remove('open');
        const q = i.querySelector('.faq-q');
        if (q) q.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // 6. On-Device Leak Report UI (P1-11)
  const Engine = window.KysmacLeakEngine;
  if (!Engine) return;

  let currentParsed = null;
  let currentTrades = [];
  let currentAnalysis = null;
  let currentReplay = null;

  const dropzone = document.getElementById('csvDropzone');
  const fileInput = document.getElementById('csvFileInput');
  const uploadBtn = document.getElementById('uploadCsvBtn');
  const sampleBtn = document.getElementById('trySampleBtn');
  const toggleMapperBtn = document.getElementById('toggleMapperBtn');
  const mapperBox = document.getElementById('columnMapper');
  const applyMapBtn = document.getElementById('applyMapBtn');
  const sourcePill = document.getElementById('leakSourcePill');
  const errBox = document.getElementById('leakError');

  const kpiNet = document.getElementById('kpiNet');
  const kpiGiveback = document.getElementById('kpiGiveback');
  const kpiTrades = document.getElementById('kpiTrades');
  const curveSvg = document.getElementById('leakCurveSvg');
  const hourBars = document.getElementById('hourBars');
  const leakRows = document.getElementById('leakRows');

  const ruleDailyStop = document.getElementById('ruleDailyStop');
  const ruleMaxTrades = document.getElementById('ruleMaxTrades');
  const ruleCooldown = document.getElementById('ruleCooldown');
  const replayVerdict = document.getElementById('replayVerdict');
  const previewReceiptBtn = document.getElementById('previewReceiptBtn');
  const downloadReceiptBtn = document.getElementById('downloadReceiptBtn');
  const receiptWrap = document.getElementById('receiptPreviewWrap');
  const receiptCanvas = document.getElementById('receiptCanvas');

  function showErr(msg) {
    if (!errBox) return;
    if (!msg) {
      errBox.classList.remove('show');
      errBox.textContent = '';
    } else {
      errBox.classList.add('show');
      errBox.textContent = msg;
    }
  }

  function populateMapper(headers, rawHeaders) {
    const selects = ['mapSymbol', 'mapSide', 'mapQty', 'mapPriceOrPnl', 'mapTime', 'mapCloseTime', 'mapCharges'];
    selects.forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = '<option value="">— None —</option>';
      headers.forEach((h, i) => {
        const opt = document.createElement('option');
        opt.value = h;
        opt.textContent = rawHeaders[i] || h;
        sel.appendChild(opt);
      });
    });

    // Best-effort preselect
    const pickFirst = (candidates) => candidates.find((c) => headers.includes(c)) || '';
    const setVal = (id, v) => { const el = document.getElementById(id); if (el && v) el.value = v; };
    setVal('mapSymbol', pickFirst(['symbol', 'tradingsymbol', 'scrip name', 'trading symbol', 'instrument', 'scrip']));
    setVal('mapSide', pickFirst(['trade_type', 'buy/sell', 'transaction type', 'side', 'type']));
    setVal('mapQty', pickFirst(['quantity', 'qty', 'traded quantity', 'lots']));
    setVal('mapPriceOrPnl', pickFirst(['price', 'trade price', 'avg price', 'pnl', 'profit', 'net_pnl']));
    setVal('mapTime', pickFirst(['order_execution_time', 'trade time', 'open_time', 'order time', 'trade_date', 'date']));
    setVal('mapCloseTime', pickFirst(['close_time', 'exit_time']));
    setVal('mapCharges', pickFirst(['charges', 'brokerage', 'commission', 'total charges', 'fees']));
  }

  function renderCurveSvg(analysis) {
    if (!curveSvg) return;
    const pts = [0, ...analysis.curve];
    const W = 640;
    const H = 210;
    const padL = 56;
    const padR = 20;
    const padT = 20;
    const padB = 26;
    const minV = Math.min(0, ...pts);
    const maxV = Math.max(1000, ...pts);
    const range = Math.max(1, maxV - minV);

    const xOf = (i) => padL + (i / Math.max(1, pts.length - 1)) * (W - padL - padR);
    const yOf = (v) => padT + ((maxV - v) / range) * (H - padT - padB);

    const zeroY = yOf(0);
    const pathD = pts.map((v, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
    const peakIdx = analysis.peakIdx >= 0 ? analysis.peakIdx + 1 : 0;
    const peakX = xOf(peakIdx);
    const peakY = yOf(pts[peakIdx]);

    curveSvg.innerHTML = `
      <line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${W - padR}" y2="${zeroY.toFixed(1)}" stroke="rgba(255,255,255,0.18)" stroke-dasharray="4 4" />
      <text x="6" y="${(zeroY + 4).toFixed(1)}" fill="#8A91A3" font-family="JetBrains Mono" font-size="10">₹0</text>
      <text x="6" y="${padT + 4}" fill="#8A91A3" font-family="JetBrains Mono" font-size="10">${Engine.formatInr(maxV)}</text>
      <text x="6" y="${H - padB}" fill="#8A91A3" font-family="JetBrains Mono" font-size="10">${Engine.formatInr(minV)}</text>
      <path d="${pathD}" fill="none" stroke="#EF4444" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
      <circle cx="${peakX.toFixed(1)}" cy="${peakY.toFixed(1)}" r="4.5" fill="#D4A853" stroke="#090A0D" stroke-width="1.5" />
      <text x="${Math.min(W - 140, peakX + 8).toFixed(1)}" y="${Math.max(14, peakY - 6).toFixed(1)}" fill="#D4A853" font-family="JetBrains Mono" font-size="10">Peak</text>
    `;
  }

  function renderAnalysisAndReplay() {
    if (!currentTrades.length) return;
    currentAnalysis = Engine.analyzeTrades(currentTrades);

    if (kpiNet) {
      kpiNet.textContent = Engine.formatInr(currentAnalysis.summary.net, true);
      kpiNet.className = 'kpi-val num ' + (currentAnalysis.summary.net < 0 ? 'neg' : 'pos');
    }
    if (kpiGiveback) {
      kpiGiveback.textContent = Engine.formatInr(-Math.abs(currentAnalysis.sumDailyGiveback));
    }
    if (kpiTrades) {
      kpiTrades.textContent = String(currentAnalysis.summary.trades);
    }

    renderCurveSvg(currentAnalysis);

    // Hourly breakdown
    if (hourBars) {
      hourBars.innerHTML = currentAnalysis.hours
        .map((h) => `
          <div class="hour-chip ${h.net < 0 ? 'neg' : ''}">
            <span class="hr-t">${h.hour}</span>
            <span class="hr-v">${Engine.formatInr(h.net, true)}</span>
          </div>
        `)
        .join('');
    }

    // Leak rows (strictly losses attributed to habits — no positive outcome claims)
    if (leakRows) {
      const maxLoss = Math.max(1, ...currentAnalysis.leaks.map((l) => Math.abs(l.lossAmount)));
      leakRows.innerHTML = currentAnalysis.leaks
        .map((l, idx) => {
          const widthPct = Math.min(100, Math.max(6, Math.round((Math.abs(l.lossAmount) / maxLoss) * 100)));
          const amtText = l.lossAmount < 0 ? Engine.formatInr(l.lossAmount) : '₹0';
          return `
            <div class="leak-row">
              <div class="leak-top">
                <span class="leak-name">${idx + 1}. ${l.label}</span>
                <span class="leak-amt">${amtText}</span>
              </div>
              <div class="leak-desc">${l.trades} trades flagged · ${l.description}</div>
              <div class="leak-bar-track"><div class="leak-bar-fill" style="width:${widthPct}%;"></div></div>
            </div>
          `;
        })
        .join('');
    }

    updateReplay();
  }

  function updateReplay() {
    if (!currentTrades.length || !currentAnalysis) return;
    currentReplay = Engine.replayRules(currentTrades, {
      dailyStopInr: Number(ruleDailyStop?.value || 0),
      maxTradesPerDay: Number(ruleMaxTrades?.value || 0),
      cooldownMinutes: Number(ruleCooldown?.value || 0),
    });

    if (replayVerdict) {
      replayVerdict.innerHTML = `
        <strong>${Engine.formatInr(currentReplay.lossFromBlockedInr)}</strong> of loss came from
        <strong>${currentReplay.blockedCount}</strong> trade(s) your rules would have blocked ·
        Rule-kept rate: <strong>${currentReplay.ruleKeptPct}%</strong>.
      `;
    }

    if (receiptWrap && receiptWrap.classList.contains('show') && receiptCanvas) {
      Engine.renderDisciplineReceipt(receiptCanvas, currentAnalysis, currentReplay);
    }
  }

  function loadCsvText(csvText, sourceLabel) {
    showErr('');
    const parsed = Engine.parseCsvText(csvText);
    currentParsed = parsed;
    if (!parsed.headers.length || !parsed.rows.length) {
      showErr('Could not read rows from that CSV file. Check that it has a header row and comma-separated values.');
      return;
    }

    populateMapper(parsed.headers, parsed.rawHeaders);
    if (toggleMapperBtn) toggleMapperBtn.style.display = 'inline-flex';

    const presetKey = Engine.detectPreset(parsed.headers);
    if (!presetKey) {
      if (mapperBox) mapperBox.classList.add('show');
      showErr('Could not auto-detect the broker format. Select your columns below and click "Apply Mapping & Analyse".');
      return;
    }

    const preset = Engine.BROKER_PRESETS[presetKey];
    const trades =
      preset.kind === 'round_trip'
        ? Engine.buildTradesFromRoundTrips(parsed.rows, preset.columns)
        : Engine.buildTradesFromFills(parsed.rows, preset.columns);

    if (!trades.length) {
      if (mapperBox) mapperBox.classList.add('show');
      showErr(`Detected ${preset.label}, but found 0 closed round-trip trades. Adjust column mapping below if needed.`);
      return;
    }

    if (mapperBox) mapperBox.classList.remove('show');
    currentTrades = trades;
    if (sourcePill) sourcePill.textContent = `On-device · ${sourceLabel || preset.label}`;
    renderAnalysisAndReplay();
  }

  // Wire buttons & drag-and-drop
  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const f = fileInput.files && fileInput.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => loadCsvText(String(reader.result || ''), f.name);
      reader.readAsText(f);
    });
  }

  if (dropzone) {
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => loadCsvText(String(reader.result || ''), f.name);
      reader.readAsText(f);
    });
  }

  if (sampleBtn) {
    sampleBtn.addEventListener('click', () => {
      loadCsvText(Engine.SAMPLE_ZERODHA_CSV, 'Illustrative Sample (Zerodha format)');
    });
  }

  if (toggleMapperBtn && mapperBox) {
    toggleMapperBtn.addEventListener('click', () => {
      mapperBox.classList.toggle('show');
    });
  }

  if (applyMapBtn) {
    applyMapBtn.addEventListener('click', () => {
      if (!currentParsed) return;
      showErr('');
      const kind = document.getElementById('mapKind')?.value || 'fills';
      const val = (id) => {
        const v = document.getElementById(id)?.value;
        return v ? [v] : [];
      };
      let trades = [];
      if (kind === 'round_trip') {
        trades = Engine.buildTradesFromRoundTrips(currentParsed.rows, {
          symbol: val('mapSymbol'),
          side: val('mapSide'),
          qty: val('mapQty'),
          gross: val('mapPriceOrPnl'),
          open_time: val('mapTime'),
          close_time: val('mapCloseTime'),
          commission: val('mapCharges'),
        });
      } else {
        trades = Engine.buildTradesFromFills(currentParsed.rows, {
          symbol: val('mapSymbol'),
          side: val('mapSide'),
          qty: val('mapQty'),
          price: val('mapPriceOrPnl'),
          time: val('mapTime'),
          commission: val('mapCharges'),
        });
      }
      if (!trades.length) {
        showErr('No closed round-trip trades matched that mapping. Verify timestamp, side, quantity, and price/P&L columns.');
        return;
      }
      currentTrades = trades;
      if (mapperBox) mapperBox.classList.remove('show');
      if (sourcePill) sourcePill.textContent = 'On-device · Custom CSV Mapping';
      renderAnalysisAndReplay();
    });
  }

  [ruleDailyStop, ruleMaxTrades, ruleCooldown].forEach((input) => {
    if (input) input.addEventListener('input', updateReplay);
  });

  if (previewReceiptBtn && receiptWrap && receiptCanvas) {
    previewReceiptBtn.addEventListener('click', () => {
      if (!currentAnalysis || !currentReplay) return;
      const open = receiptWrap.classList.toggle('show');
      if (open) {
        Engine.renderDisciplineReceipt(receiptCanvas, currentAnalysis, currentReplay);
      }
    });
  }

  if (downloadReceiptBtn && receiptCanvas) {
    downloadReceiptBtn.addEventListener('click', () => {
      if (!currentAnalysis || !currentReplay) return;
      Engine.renderDisciplineReceipt(receiptCanvas, currentAnalysis, currentReplay);
      const url = receiptCanvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kysmac-discipline-receipt.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  }

  // Auto-load the bundled illustrative sample on page load so the interactive Leak Report is immediately live
  loadCsvText(Engine.SAMPLE_ZERODHA_CSV, 'Illustrative Sample (Zerodha format)');
})();
