/* Kysmac Technologies — Interactive UI & On-Device Report Leak Report */
(function () {
  // Mobile menu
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

  // FAQ Accordion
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

  // Best interactive sample scenarios
  const BEST_SCENARIOS = {
    expiry: {
      badge: 'Acting differently',
      badgeClass: 'badge badge-red',
      todayWindow: '13:45–15:10 IST',
      todaySize: '4 times your usual size',
      todayPace: '6 entries in 14 min',
      todayAction: 'Trying to win back a loss',
      bestWindow: '09:30–11:15 IST',
      bestSize: 'Same amount each time',
      bestPace: 'Max 2 / hour',
      bestAction: '15-minute break after a loss',
      align: 34,
      color: 'var(--red)',
      verdict: 'Example: Similar rushed trades near the end of the day cost ₹18,400 over 9 past days.',
    },
    calm: {
      badge: 'Aligned',
      badgeClass: 'badge badge-green',
      todayWindow: '09:35–10:50 IST',
      todaySize: 'Same amount each time',
      todayPace: '2 entries in 75 min',
      todayAction: 'Waiting for setup',
      bestWindow: '09:30–11:15 IST',
      bestSize: 'Same amount each time',
      bestPace: 'Max 2 / hour',
      bestAction: '15-minute break after a loss',
      align: 94,
      color: 'var(--green)',
      verdict: 'Example: Today’s timing and trade sizes are close to your calmest days.',
    },
    sip: {
      badge: 'Off-Plan',
      badgeClass: 'badge badge-red',
      todayWindow: 'Drawdown week',
      todaySize: 'SIP paused (₹0)',
      todayPace: '2 redemptions / 30d',
      todayAction: 'Reacting to headlines',
      bestWindow: 'Monthly SIP date',
      bestSize: '₹15,000 fixed SIP',
      bestPace: '0 panic exits',
      bestAction: 'Hold through volatility',
      align: 41,
      color: 'var(--red)',
      verdict: 'Example: When you paused monthly investments during past market falls, the gap between your return and your fund’s return grew by 4.2%.',
    },
  };

  const scenarioBtns = Array.from(document.querySelectorAll('[data-best-scenario]'));
  function setBestScenario(key) {
    const s = BEST_SCENARIOS[key];
    if (!s) return;
    scenarioBtns.forEach((b) => b.classList.toggle('active', b.dataset.bestScenario === key));
    const badge = document.getElementById('bestTodayBadge');
    if (badge) {
      badge.textContent = s.badge;
      badge.className = s.badgeClass;
    }
    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setText('bestTodayWindow', s.todayWindow);
    setText('bestTodaySize', s.todaySize);
    setText('bestTodayPace', s.todayPace);
    setText('bestTodayAction', s.todayAction);
    setText('bestBestWindow', s.bestWindow);
    setText('bestBestSize', s.bestSize);
    setText('bestBestPace', s.bestPace);
    setText('bestBestAction', s.bestAction);
    setText('bestVerdict', s.verdict);
    const alignEl = document.getElementById('bestAlignVal');
    if (alignEl) {
      alignEl.textContent = s.align + '%';
      alignEl.style.color = s.color;
    }
    const fill = document.getElementById('bestMeterFill');
    if (fill) {
      fill.style.width = s.align + '%';
      fill.style.background = s.color;
    }
  }
  scenarioBtns.forEach((btn) => btn.addEventListener('click', () => setBestScenario(btn.dataset.bestScenario)));

  // Savings interactive sweep arithmetic (pure contribution math, zero return promises)
  const sweepBtns = Array.from(document.querySelectorAll('[data-savings-amt]'));
  function setSavingsAmt(amt) {
    const n = Number(amt) || 500;
    sweepBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.savingsAmt) === n));
    const fmt = (v) => '₹' + v.toLocaleString('en-IN');
    const perBreak = document.getElementById('savingsPerBreak');
    const monthly = document.getElementById('savingsMonthly');
    const annual = document.getElementById('savingsAnnual');
    if (perBreak) perBreak.textContent = fmt(n);
    if (monthly) monthly.textContent = fmt(n * 4) + ' saved per month';
    if (annual) annual.textContent = fmt(n * 48) + ' / yr';
  }
  sweepBtns.forEach((btn) => btn.addEventListener('click', () => setSavingsAmt(btn.dataset.savingsAmt)));

  // On-Device Report Leak Report Engine
  const E = window.KysmacLeakEngine;
  if (!E) return;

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

  let currentParsed = null;
  let currentTrades = [];
  let currentAnalysis = null;
  let currentReplay = null;

  function showErr(msg) {
    if (!errBox) return;
    if (!msg) {
      errBox.textContent = '';
      errBox.classList.remove('show');
    } else {
      errBox.textContent = msg;
      errBox.classList.add('show');
    }
  }

  function populateMapper(headers, rawHeaders) {
    const ids = ['mapSymbol', 'mapSide', 'mapQty', 'mapPriceOrPnl', 'mapTime', 'mapCloseTime', 'mapCharges'];
    ids.forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = '<option value="">— None —</option>';
      headers.forEach((h, idx) => {
        const opt = document.createElement('option');
        opt.value = h;
        opt.textContent = rawHeaders[idx] || h;
        opt.setAttribute('translate', 'no');
        sel.appendChild(opt);
      });
    });
    const pick = (patterns) => headers.find((h) => patterns.some((p) => h.includes(p))) || '';
    const setVal = (id, v) => { const el = document.getElementById(id); if (el && v) el.value = v; };
    setVal('mapSymbol', pick(['symbol', 'scrip', 'instrument', 'contract']));
    setVal('mapSide', pick(['trade_type', 'side', 'buy/sell', 'type', 'transaction']));
    setVal('mapQty', pick(['quantity', 'qty', 'filled']));
    setVal('mapPriceOrPnl', pick(['price', 'pnl', 'p&l', 'profit', 'net']));
    setVal('mapTime', pick(['order_execution_time', 'execution_time', 'trade_time', 'time', 'date']));
    setVal('mapCloseTime', pick(['exit_time', 'close_time']));
    setVal('mapCharges', pick(['charges', 'brokerage', 'fee', 'commission']));
  }

  function renderCurveSvg(analysis) {
    if (!curveSvg) return;
    const pts = analysis.curve || [];
    if (!pts.length) {
      curveSvg.innerHTML = '<text x="270" y="85" text-anchor="middle" fill="#7F8799" font-size="12" font-family="JetBrains Mono">No trades to show on the chart</text>';
      return;
    }
    const W = 540, H = 165, padL = 12, padR = 12, padT = 22, padB = 22;
    const vals = [0, ...pts];
    const minV = Math.min(...vals, 0);
    const maxV = Math.max(...vals, 0);
    const span = Math.max(maxV - minV, 1);
    const mapX = (i) => padL + (i / Math.max(vals.length - 1, 1)) * (W - padL - padR);
    const mapY = (v) => padT + ((maxV - v) / span) * (H - padT - padB);
    const zeroY = mapY(0);

    const d = vals.map((v, i) => (i === 0 ? 'M' : 'L') + mapX(i).toFixed(1) + ',' + mapY(v).toFixed(1)).join(' ');
    const area = d + ' L' + mapX(vals.length - 1).toFixed(1) + ',' + zeroY.toFixed(1) + ' L' + mapX(0).toFixed(1) + ',' + zeroY.toFixed(1) + ' Z';

    const peakVal = analysis.peakCum || 0;
    const peakIdx = (analysis.peakIdx >= 0 ? analysis.peakIdx + 1 : 0);
    const endVal = vals[vals.length - 1];
    const stroke = endVal >= 0 ? '#22C55E' : '#EF4444';
    const fill = endVal >= 0 ? 'rgba(34,197,94,0.14)' : 'rgba(239,68,68,0.14)';

    curveSvg.innerHTML = [
      '<line x1="' + padL + '" y1="' + zeroY.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + zeroY.toFixed(1) + '" stroke="rgba(255,255,255,0.16)" stroke-dasharray="4 4" />',
      '<path d="' + area + '" fill="' + fill + '" />',
      '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="2.2" stroke-linejoin="round" />',
      peakVal > 0 ? '<circle cx="' + mapX(peakIdx).toFixed(1) + '" cy="' + mapY(peakVal).toFixed(1) + '" r="4" fill="#D4A853" />' : '',
      peakVal > 0 ? '<text x="' + Math.min(Math.max(mapX(peakIdx), 75), W - 75).toFixed(1) + '" y="' + Math.max(mapY(peakVal) - 8, 13).toFixed(1) + '" text-anchor="middle" fill="#D4A853" font-size="10.5" font-family="JetBrains Mono">Peak ' + E.formatInr(peakVal, true) + '</text>' : '',
      '<circle cx="' + mapX(vals.length - 1).toFixed(1) + '" cy="' + mapY(endVal).toFixed(1) + '" r="4" fill="' + stroke + '" />',
      '<text x="' + (W - padR) + '" y="' + (H - 5) + '" text-anchor="end" fill="#9CA3B3" font-size="10.5" font-family="JetBrains Mono">Close: ' + E.formatInr(endVal, true) + '</text>',
    ].join('');
  }

  function renderAnalysisAndReplay() {
    if (!currentAnalysis) return;
    const a = currentAnalysis;
    const net = a.summary ? a.summary.net : a.endingCum;
    const gb = a.sumDailyGiveback || 0;
    const count = (a.summary && (a.summary.trades ?? a.summary.n ?? a.summary.count)) || currentTrades.length;

    if (kpiNet) {
      kpiNet.textContent = E.formatInr(net, true);
      kpiNet.className = 'kpi-val num ' + (net >= 0 ? 'pos' : 'neg');
    }
    if (kpiGiveback) {
      kpiGiveback.textContent = gb < 0 ? E.formatInr(gb, false) : (gb > 0 ? '-' + E.formatInr(gb, false) : '₹0');
      kpiGiveback.className = 'kpi-val num ' + (gb !== 0 ? 'neg' : 'pos');
    }
    if (kpiTrades) {
      kpiTrades.textContent = String(count || 0);
    }

    renderCurveSvg(a);

    if (hourBars) {
      const hours = (a.hours || []).filter((h) => h.count > 0 || h.net !== 0);
      const maxAbs = Math.max(...hours.map((h) => Math.abs(h.net)), 1);
      hourBars.innerHTML = hours.map((h) => {
        const w = Math.max(Math.round((Math.abs(h.net) / maxAbs) * 100), 4);
        const cls = h.net >= 0 ? 'pos' : 'neg';
        return '<div class="hour-row">'
          + '<span>' + h.hour + ' IST</span>'
          + '<div class="hour-track"><div class="hour-fill ' + cls + '" style="width:' + w + '%"></div></div>'
          + '<span style="text-align:right;color:' + (h.net >= 0 ? 'var(--green)' : 'var(--red)') + ';">' + E.formatInr(h.net, true) + '</span>'
          + '</div>';
      }).join('');
    }

    if (leakRows) {
      const leaks = a.leaks || [];
      leakRows.innerHTML = leaks.map((r) => {
        const isLoss = r.lossAmount < 0;
        const amtText = isLoss ? E.formatInr(r.lossAmount, false) : '₹0';
        return '<div class="leak-row">'
          + '<div><div class="leak-row-name">' + r.label + '</div><div class="leak-row-sub">' + r.trades + ' trades flagged · ' + r.description + '</div></div>'
          + '<div class="leak-row-amt' + (isLoss ? '' : ' muted') + '">' + amtText + '</div>'
          + '</div>';
      }).join('');
    }

    updateReplay();
  }

  function updateReplay() {
    if (!currentTrades.length) return;
    const rules = {
      dailyStopInr: Math.max(0, Number(ruleDailyStop?.value) || 0),
      maxTradesPerDay: Math.max(1, Number(ruleMaxTrades?.value) || 4),
      cooldownMinutes: Math.max(0, Number(ruleCooldown?.value) || 0),
    };
    currentReplay = E.replayRules(currentTrades, rules);
    if (replayVerdict && currentReplay) {
      replayVerdict.innerHTML =
        '<strong>Test on your past trades:</strong> '
        + '<span class="mono" style="color:var(--brass);">' + E.formatInr(currentReplay.lossFromBlockedInr, false) + '</span> of loss came from '
        + '<span class="mono">' + currentReplay.blockedCount + '</span> trade(s) your rules would have blocked · '
        + 'Rule-kept rate: <span class="mono" style="color:var(--brass);">' + currentReplay.ruleKeptPct + '%</span>. '
        + '<span style="color:var(--text-light-dim);">This only tests past trades. It does not predict or promise future results.</span>';
    }
    if (receiptWrap && receiptWrap.classList.contains('open') && receiptCanvas) {
      E.renderDisciplineReceipt(receiptCanvas, currentAnalysis, currentReplay);
    }
  }

  function loadCsvText(csvText, sourceLabel) {
    showErr('');
    try {
      const parsed = E.parseCsvText(csvText);
      if (!parsed || !parsed.rows || !parsed.rows.length) {
        showErr('No trades were found in this file. Check that it is a CSV file downloaded from your broker.');
        return;
      }
      currentParsed = parsed;
      if (sourcePill) sourcePill.textContent = sourceLabel;
      populateMapper(parsed.headers, parsed.rawHeaders || parsed.headers);

      const presetKey = E.detectPreset(parsed.headers);
      const preset = presetKey ? E.BROKER_PRESETS[presetKey] : null;
      let trades = [];
      if (preset && preset.kind === 'round_trip') {
        trades = E.buildTradesFromRoundTrips(parsed.rows, preset.columns);
      } else if (preset) {
        trades = E.buildTradesFromFills(parsed.rows, preset.columns);
      }

      if (!trades.length) {
        if (toggleMapperBtn) toggleMapperBtn.style.display = 'inline-flex';
        if (mapperBox) mapperBox.classList.add('open');
        showErr(window.KYSMAC_AI.fill('Stoiq could not recognise the columns in this file. Match the columns below. Your file still stays on your device.'));
        return;
      }

      if (toggleMapperBtn) toggleMapperBtn.style.display = 'inline-flex';
      if (mapperBox) mapperBox.classList.remove('open');
      currentTrades = trades;
      currentAnalysis = E.analyzeTrades(trades);
      renderAnalysisAndReplay();
    } catch (err) {
      showErr('Could not read this file on your device: ' + (err && err.message ? err.message : String(err)));
    }
  }

  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => loadCsvText(String(reader.result || ''), 'On your device · ' + file.name);
      reader.readAsText(file);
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
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => loadCsvText(String(reader.result || ''), 'On your device · ' + file.name);
      reader.readAsText(file);
    });
  }

  if (sampleBtn) {
    sampleBtn.addEventListener('click', () => {
      loadCsvText(E.SAMPLE_ZERODHA_CSV, 'On your device · Example data');
    });
  }

  if (toggleMapperBtn && mapperBox) {
    toggleMapperBtn.addEventListener('click', () => {
      mapperBox.classList.toggle('open');
    });
  }

  if (applyMapBtn) {
    applyMapBtn.addEventListener('click', () => {
      if (!currentParsed) return;
      showErr('');
      const kind = document.getElementById('mapKind')?.value || 'fills';
      const arr = (id) => { const v = document.getElementById(id)?.value; return v ? [v] : []; };
      const map = {
        symbol: arr('mapSymbol'),
        side: arr('mapSide'),
        qty: arr('mapQty'),
        price: arr('mapPriceOrPnl'),
        gross: arr('mapPriceOrPnl'),
        time: arr('mapTime'),
        open_time: arr('mapTime'),
        close_time: arr('mapCloseTime'),
        commission: arr('mapCharges'),
      };
      const trades = kind === 'roundtrips'
        ? E.buildTradesFromRoundTrips(currentParsed.rows, map)
        : E.buildTradesFromFills(currentParsed.rows, map);
      if (!trades.length) {
        showErr('No valid trades were found. Check the name, quantity, price or profit/loss, and time columns.');
        return;
      }
      currentTrades = trades;
      currentAnalysis = E.analyzeTrades(trades);
      if (mapperBox) mapperBox.classList.remove('open');
      renderAnalysisAndReplay();
    });
  }

  [ruleDailyStop, ruleMaxTrades, ruleCooldown].forEach((input) => {
    if (input) input.addEventListener('input', updateReplay);
  });

  if (previewReceiptBtn && receiptWrap && receiptCanvas) {
    previewReceiptBtn.addEventListener('click', () => {
      if (!currentAnalysis) return;
      const open = receiptWrap.classList.toggle('open');
      previewReceiptBtn.textContent = open ? 'Hide discipline score receipt' : 'Preview discipline score receipt';
      if (open) {
        E.renderDisciplineReceipt(receiptCanvas, currentAnalysis, currentReplay);
      }
    });
  }

  if (downloadReceiptBtn && receiptCanvas) {
    downloadReceiptBtn.addEventListener('click', () => {
      if (!currentAnalysis) return;
      E.renderDisciplineReceipt(receiptCanvas, currentAnalysis, currentReplay);
      const link = document.createElement('a');
      link.download = 'kysmac-discipline-receipt.png';
      link.href = receiptCanvas.toDataURL('image/png');
      link.click();
    });
  }

  document.addEventListener('kysmac:languagechange', () => {
    if (receiptWrap && receiptWrap.classList.contains('open') && receiptCanvas && currentAnalysis) {
      E.renderDisciplineReceipt(receiptCanvas, currentAnalysis, currentReplay);
    }
  });

  // Initialise default sample on load
  loadCsvText(E.SAMPLE_ZERODHA_CSV, 'On your device · Example data');
})();
