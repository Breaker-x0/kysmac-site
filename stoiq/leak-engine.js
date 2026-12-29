/* ============================================================
   Kysmac On-Device Leak Report Engine (100% client-side)
   Ported from kysmac-guard/leak_report (mapping.py + analyze.py)
   No data is ever uploaded or sent to any server.
   ============================================================ */

(function (global) {
  'use strict';

  const BROKER_PRESETS = {
    zerodha: {
      label: 'Zerodha Console Tradebook',
      kind: 'fills',
      detect: ['symbol', 'trade_type', 'quantity', 'order_execution_time'],
      columns: {
        symbol: ['symbol', 'tradingsymbol'],
        side: ['trade_type', 'type', 'transaction_type'],
        qty: ['quantity', 'qty'],
        price: ['price', 'average_price'],
        trade_id: ['trade_id', 'order_id'],
        time: ['order_execution_time', 'trade_date', 'execution_time'],
        commission: ['charges', 'brokerage', 'total_charges'],
      },
    },
    upstox: {
      label: 'Upstox Trade Report',
      kind: 'fills',
      detect: ['scrip name', 'buy/sell'],
      columns: {
        symbol: ['scrip name', 'symbol', 'scrip_name'],
        side: ['buy/sell', 'side', 'trade type'],
        qty: ['quantity', 'qty'],
        price: ['price', 'trade price'],
        trade_id: ['trade no', 'trade id', 'trade_id'],
        time: ['trade time', 'date', 'trade date'],
        commission: ['brokerage', 'charges', 'total charges'],
      },
    },
    kotak: {
      label: 'Kotak Neo Trade Book',
      kind: 'fills',
      detect: ['trading symbol', 'transaction type'],
      columns: {
        symbol: ['trading symbol', 'symbol', 'scrip', 'security name'],
        side: ['transaction type', 'buy/sell', 'side'],
        qty: ['quantity', 'qty', 'traded quantity'],
        price: ['price', 'trade price', 'avg price'],
        trade_id: ['trade no', 'trade number', 'trade id'],
        time: ['trade time', 'order time', 'trade date', 'date'],
        commission: ['brokerage', 'charges', 'total charges'],
      },
    },
    roundtrip: {
      label: 'Generic Round-Trip CSV',
      kind: 'round_trip',
      detect: ['open_time', 'close_time', 'pnl'],
      columns: {
        symbol: ['symbol', 'instrument', 'scrip'],
        side: ['side', 'type', 'direction'],
        qty: ['qty', 'quantity', 'lots'],
        open_time: ['open_time', 'entry_time', 'opening_time_utc', 'open time'],
        close_time: ['close_time', 'exit_time', 'closing_time_utc', 'close time'],
        gross: ['pnl', 'profit', 'gross_pnl', 'gross', 'net_pnl'],
        commission: ['commission', 'charges', 'brokerage', 'fees'],
        swap: ['swap'],
        trade_id: ['trade_id', 'ticket', 'id'],
      },
    },
  };

  function normHeader(h) {
    return String(h || '').replace(/^\uFEFF/, '').trim().toLowerCase();
  }

  function parseCsvText(text) {
    const clean = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const rawLines = clean.split('\n').filter((l) => l.trim().length > 0);
    if (!rawLines.length) return { headers: [], rawHeaders: [], rows: [] };

    // Some Indian broker exports include title rows before the actual CSV header.
    let startIdx = 0;
    for (let i = 0; i < Math.min(15, rawLines.length); i++) {
      if ((rawLines[i].match(/,/g) || []).length >= 3) {
        startIdx = i;
        break;
      }
    }

    const parsed = [];
    for (let i = startIdx; i < rawLines.length; i++) {
      parsed.push(parseCsvLine(rawLines[i]));
    }
    if (!parsed.length) return { headers: [], rawHeaders: [], rows: [] };

    const rawHeaders = parsed[0].map((h) => String(h || '').trim());
    const headers = rawHeaders.map(normHeader);
    const rows = [];
    for (let i = 1; i < parsed.length; i++) {
      const cells = parsed[i];
      if (!cells || cells.every((c) => !String(c || '').trim())) continue;
      const obj = {};
      for (let j = 0; j < headers.length; j++) {
        if (headers[j]) obj[headers[j]] = String(cells[j] ?? '').trim();
      }
      rows.push(obj);
    }
    return { headers, rawHeaders, rows };
  }

  function parseCsvLine(line) {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cur += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          out.push(cur);
          cur = '';
        } else {
          cur += ch;
        }
      }
    }
    out.push(cur);
    return out;
  }

  function parseNum(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).replace(/[₹$,\s]/g, '').trim();
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  function parseSide(v) {
    const s = String(v || '').trim().toLowerCase();
    if (['buy', 'b', 'long'].includes(s)) return 'buy';
    if (['sell', 's', 'short'].includes(s)) return 'sell';
    return null;
  }

  function parseIstDate(v) {
    if (!v) return null;
    const s = String(v).trim();
    // Try ISO-like YYYY-MM-DD[T ]HH:MM[:SS]
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (m) {
      return makeIstDate(+m[1], +m[2], +m[3], +(m[4] || 9), +(m[5] || 15), +(m[6] || 0));
    }
    // Try DD-MM-YYYY or DD/MM/YYYY [HH:MM[:SS]]
    m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (m) {
      return makeIstDate(+m[3], +m[2], +m[1], +(m[4] || 9), +(m[5] || 15), +(m[6] || 0));
    }
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) return d;
    return null;
  }

  function makeIstDate(y, mo, d, h, mi, se) {
    // Represent IST time as UTC ms minus 5h30m so getIstParts() is deterministic across any browser timezone
    const utcMs = Date.UTC(y, mo - 1, d, h, mi, se) - 330 * 60 * 1000;
    return new Date(utcMs);
  }

  function getIstParts(date) {
    const shifted = new Date(date.getTime() + 330 * 60 * 1000);
    const y = shifted.getUTCFullYear();
    const mo = String(shifted.getUTCMonth() + 1).padStart(2, '0');
    const da = String(shifted.getUTCDate()).padStart(2, '0');
    const hh = shifted.getUTCHours();
    const mm = shifted.getUTCMinutes();
    return {
      dateStr: `${y}-${mo}-${da}`,
      hour: hh,
      hourLabel: `${String(hh).padStart(2, '0')}:00`,
      minute: mm,
    };
  }

  function pickCol(row, candidates) {
    for (const c of candidates || []) {
      const k = normHeader(c);
      if (k && row[k] !== undefined && row[k] !== '') return row[k];
    }
    return null;
  }

  function detectPreset(headers) {
    const hs = new Set(headers);
    let best = null;
    let bestScore = 0;
    for (const [key, preset] of Object.entries(BROKER_PRESETS)) {
      const score = preset.detect.reduce((acc, h) => acc + (hs.has(h) ? 1 : 0), 0);
      const minNeeded = Math.max(2, preset.detect.length - 1);
      if (score > bestScore && score >= minNeeded) {
        best = key;
        bestScore = score;
      }
    }
    return best;
  }

  function buildTradesFromFills(rows, colMap) {
    const fills = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const t = parseIstDate(pickCol(r, colMap.time));
      const qty = parseNum(pickCol(r, colMap.qty));
      const px = parseNum(pickCol(r, colMap.price));
      const side = parseSide(pickCol(r, colMap.side));
      if (!t || !qty || px === null || !side) continue;
      fills.push({
        i,
        t,
        sym: pickCol(r, colMap.symbol) || 'UNKNOWN',
        side,
        qty: Math.abs(qty),
        px,
        fee: Math.abs(parseNum(pickCol(r, colMap.commission)) || 0),
        id: pickCol(r, colMap.trade_id) || String(i + 1),
      });
    }
    fills.sort((a, b) => (a.t - b.t) || (a.i - b.i));

    const books = {};
    const trades = [];
    for (const f of fills) {
      if (!books[f.sym]) books[f.sym] = [];
      const book = books[f.sym];
      let remaining = f.qty;
      const feePer = f.qty ? f.fee / f.qty : 0;

      while (remaining > 1e-9 && book.length && book[0].side !== f.side) {
        const lot = book[0];
        const q = Math.min(remaining, lot.qty);
        const gross = lot.side === 'buy' ? (f.px - lot.px) * q : (lot.px - f.px) * q;
        const fee = lot.feePer * q + feePer * q;
        const commission = -Math.abs(fee);
        trades.push({
          tradeId: `${lot.id}-${f.id}-${trades.length}`,
          openTime: lot.t,
          closeTime: f.t,
          side: lot.side,
          qty: q,
          symbol: f.sym,
          openPrice: lot.px,
          closePrice: f.px,
          commission,
          swap: 0,
          gross,
          net: gross + commission,
        });
        lot.qty -= q;
        remaining -= q;
        if (lot.qty <= 1e-9) book.shift();
      }
      if (remaining > 1e-9) {
        book.push({ ...f, qty: remaining, feePer });
      }
    }
    return trades;
  }

  function buildTradesFromRoundTrips(rows, colMap) {
    const trades = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const ot = parseIstDate(pickCol(r, colMap.open_time));
      const ct = parseIstDate(pickCol(r, colMap.close_time)) || ot;
      const gross = parseNum(pickCol(r, colMap.gross));
      if (!ot || gross === null) continue;
      const commRaw = parseNum(pickCol(r, colMap.commission)) || 0;
      const swapRaw = parseNum(pickCol(r, colMap.swap)) || 0;
      const commission = commRaw > 0 ? -commRaw : commRaw;
      const swap = swapRaw;
      trades.push({
        tradeId: pickCol(r, colMap.trade_id) || String(i + 1),
        openTime: ot,
        closeTime: ct,
        side: parseSide(pickCol(r, colMap.side)) || 'buy',
        qty: Math.abs(parseNum(pickCol(r, colMap.qty)) || 1),
        symbol: pickCol(r, colMap.symbol) || 'UNKNOWN',
        commission,
        swap,
        gross,
        net: gross + commission + swap,
      });
    }
    return trades;
  }

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function statsOf(list) {
    const n = list.length;
    const net = list.reduce((s, t) => s + t.net, 0);
    const gross = list.reduce((s, t) => s + t.gross, 0);
    const costs = list.reduce((s, t) => s + t.commission + t.swap, 0);
    const lossesOnly = list.reduce((s, t) => s + (t.net < 0 ? t.net : 0), 0);
    const wins = list.filter((t) => t.net > 0).length;
    return {
      trades: n,
      net: round2(net),
      gross: round2(gross),
      costs: round2(costs),
      lossesOnly: round2(lossesOnly),
      winRate: n ? Math.round((wins / n) * 1000) / 10 : 0,
    };
  }

  function analyzeTrades(trades, cfg = {}) {
    if (!trades || !trades.length) {
      throw new Error('No completed trades were found in this file. Check the columns and make sure it includes both buys and sells.');
    }
    const stackSeconds = cfg.stackSeconds ?? 5;
    const revengeMinutes = cfg.revengeMinutes ?? 10;

    const byOpen = [...trades].sort((a, b) => (a.openTime - b.openTime) || a.tradeId.localeCompare(b.tradeId));
    const byClose = [...trades].sort((a, b) => (a.closeTime - b.closeTime) || a.tradeId.localeCompare(b.tradeId));

    const summary = statsOf(trades);

    // Cumulative equity curve + peak giveback
    let cum = 0;
    let peak = 0;
    let peakIdx = -1;
    const curve = [];
    for (let i = 0; i < byClose.length; i++) {
      cum += byClose[i].net;
      curve.push(round2(cum));
      if (cum > peak) {
        peak = cum;
        peakIdx = i;
      }
    }
    const afterPeak = byClose.slice(peakIdx + 1);

    // Daily intraday peak & giveback
    const byDay = {};
    for (const t of byClose) {
      const d = getIstParts(t.closeTime).dateStr;
      if (!byDay[d]) byDay[d] = [];
      byDay[d].push(t);
    }
    let sumDailyGiveback = 0;
    let dailyAfterPeakTrades = [];
    for (const d of Object.keys(byDay).sort()) {
      let dc = 0;
      let dpk = 0;
      let dpkIdx = -1;
      const list = byDay[d];
      for (let i = 0; i < list.length; i++) {
        dc += list[i].net;
        if (dc > dpk) {
          dpk = dc;
          dpkIdx = i;
        }
      }
      sumDailyGiveback += Math.max(0, dpk - dc);
      if (dpkIdx >= 0 && dpkIdx < list.length - 1) {
        dailyAfterPeakTrades = dailyAfterPeakTrades.concat(list.slice(dpkIdx + 1));
      }
    }

    // Habit flags
    const flags = {
      after_peak: new Set(dailyAfterPeakTrades.map((t) => t.tradeId)),
      stacking: new Set(),
      revenge: new Set(),
      oversize_after_loss: new Set(),
      losing_streak: new Set(),
    };

    for (let i = 1; i < byOpen.length; i++) {
      const gapSec = (byOpen[i].openTime - byOpen[i - 1].openTime) / 1000;
      if (gapSec <= stackSeconds) {
        flags.stacking.add(byOpen[i].tradeId);
      }
    }

    // Helper: last closed trade before openTime
    function lastClosedBefore(trade) {
      let best = null;
      for (let i = byClose.length - 1; i >= 0; i--) {
        const c = byClose[i];
        if (c.tradeId === trade.tradeId) continue;
        if (c.closeTime <= trade.openTime) {
          best = c;
          break;
        }
      }
      return best;
    }

    // Consecutive losing streak tracker by close order
    let consecLosses = 0;
    const streakIds = new Set();
    for (const t of byClose) {
      if (consecLosses >= 2) {
        streakIds.add(t.tradeId);
      }
      if (t.net < 0) consecLosses++;
      else consecLosses = 0;
    }
    flags.losing_streak = streakIds;

    for (const t of byOpen) {
      const prev = lastClosedBefore(t);
      if (!prev) continue;
      const gapMin = (t.openTime - prev.closeTime) / 60000;
      if (prev.net < 0 && gapMin <= revengeMinutes) {
        flags.revenge.add(t.tradeId);
      }
      if (prev.net < 0 && t.qty > prev.qty + 1e-9) {
        flags.oversize_after_loss.add(t.tradeId);
      }
    }

    // Combine revenge + losing-streak + oversize after loss for the "Trades after losing money" bucket
    const revengeCombinedIds = new Set([
      ...flags.revenge,
      ...flags.oversize_after_loss,
      ...flags.losing_streak,
    ]);

    const idx = Object.fromEntries(trades.map((t) => [t.tradeId, t]));
    const pickGroup = (set) => [...set].map((id) => idx[id]).filter(Boolean);

    // Hourly breakdown (IST)
    const hourBuckets = {};
    for (const t of byOpen) {
      const hl = getIstParts(t.openTime).hourLabel;
      if (!hourBuckets[hl]) hourBuckets[hl] = [];
      hourBuckets[hl].push(t);
    }
    const hours = Object.keys(hourBuckets)
      .sort()
      .map((hl) => ({ hour: hl, ...statsOf(hourBuckets[hl]) }));
    const worstHours = hours.filter((h) => h.net < 0).sort((a, b) => a.net - b.net).slice(0, 3);
    const worstHourSet = new Set(worstHours.map((h) => h.hour));
    const worstHourTrades = byOpen.filter((t) => worstHourSet.has(getIstParts(t.openTime).hourLabel));

    const afterPeakGroup = dailyAfterPeakTrades.length ? dailyAfterPeakTrades : afterPeak;
    const stackingGroup = pickGroup(flags.stacking);
    const revengeGroup = pickGroup(revengeCombinedIds);

    const leaks = [
      {
        key: 'after_peak',
        label: "Trading after the day's best point",
        description: 'Trades closed after you reached your best result for the day.',
        trades: afterPeakGroup.length,
        lossAmount: round2(-Math.abs(sumDailyGiveback || Math.max(0, peak - cum))),
        net: statsOf(afterPeakGroup).net,
        pctTrades: Math.round((afterPeakGroup.length / trades.length) * 100),
      },
      {
        key: 'revenge',
        label: 'Trades after losing money',
        description: `Re-entries within ${revengeMinutes} min of a loss, size jumps after a loss, or trades placed during a 2+ losing streak.`,
        trades: revengeGroup.length,
        lossAmount: statsOf(revengeGroup).lossesOnly,
        net: statsOf(revengeGroup).net,
        pctTrades: Math.round((revengeGroup.length / trades.length) * 100),
      },
      {
        key: 'stacking',
        label: 'Too many quick trades',
        description: `Entries opened within ${stackSeconds} seconds of the previous entry.`,
        trades: stackingGroup.length,
        lossAmount: statsOf(stackingGroup).lossesOnly,
        net: statsOf(stackingGroup).net,
        pctTrades: Math.round((stackingGroup.length / trades.length) * 100),
      },
      {
        key: 'cost_bleed',
        label: 'Broker and other fees',
        description: 'All recorded fees for your trades.',
        trades: trades.length,
        lossAmount: round2(-Math.abs(summary.costs)),
        net: summary.costs,
        pctTrades: 100,
      },
      {
        key: 'bad_hours',
        label: worstHours.length
          ? `Time-of-Day Leaks (${worstHours.map((h) => h.hour).join(', ')} IST)`
          : 'Time-of-Day Leaks',
        description: 'Losses during the hours when you did worst.',
        trades: worstHourTrades.length,
        lossAmount: round2(worstHours.reduce((s, h) => s + h.net, 0)),
        net: round2(worstHours.reduce((s, h) => s + h.net, 0)),
        pctTrades: Math.round((worstHourTrades.length / trades.length) * 100),
      },
    ];

    // Sort leaks by magnitude of loss (most negative first)
    leaks.sort((a, b) => a.lossAmount - b.lossAmount);

    return {
      summary,
      curve,
      peakCum: round2(peak),
      peakIdx,
      endingCum: round2(cum),
      sumDailyGiveback: round2(sumDailyGiveback),
      daysCount: Object.keys(byDay).length,
      leaks,
      hours,
      worstHours,
      byOpen,
      byClose,
    };
  }

  function replayRules(trades, rules) {
    const dailyStop = Math.max(0, Number(rules.dailyStopInr) || 0);
    const maxTrades = Math.max(0, Number(rules.maxTradesPerDay) || 0);
    const cooldownMin = Math.max(0, Number(rules.cooldownMinutes) || 0);

    const byOpen = [...trades].sort((a, b) => (a.openTime - b.openTime) || a.tradeId.localeCompare(b.tradeId));
    const days = {};
    for (const t of byOpen) {
      const d = getIstParts(t.openTime).dateStr;
      if (!days[d]) days[d] = [];
      days[d].push(t);
    }

    let blockedTrades = [];
    let keptTrades = [];
    const reasons = { dailyStop: 0, maxTrades: 0, cooldown: 0 };

    for (const d of Object.keys(days).sort()) {
      const dayList = days[d];
      let realizedSoFar = 0;
      let countSoFar = 0;
      let lastLossClose = null;

      for (const t of dayList) {
        let blocked = false;
        if (dailyStop > 0 && realizedSoFar <= -dailyStop) {
          blocked = true;
          reasons.dailyStop++;
        } else if (maxTrades > 0 && countSoFar >= maxTrades) {
          blocked = true;
          reasons.maxTrades++;
        } else if (cooldownMin > 0 && lastLossClose && (t.openTime - lastLossClose) / 60000 < cooldownMin) {
          blocked = true;
          reasons.cooldown++;
        }

        if (blocked) {
          blockedTrades.push(t);
        } else {
          keptTrades.push(t);
          realizedSoFar += t.net;
          countSoFar++;
          if (t.net < 0) lastLossClose = t.closeTime;
        }
      }
    }

    // Strict compliance: report ONLY losses that came from blocked trades (no positive outcome / profit claim)
    const lossFromBlocked = round2(
      blockedTrades.reduce((sum, t) => sum + (t.net < 0 ? Math.abs(t.net) : 0), 0)
    );
    const ruleKeptPct = trades.length ? Math.round((keptTrades.length / trades.length) * 100) : 100;

    return {
      totalTrades: trades.length,
      blockedCount: blockedTrades.length,
      keptCount: keptTrades.length,
      ruleKeptPct,
      lossFromBlockedInr: lossFromBlocked,
      reasons,
    };
  }

  function formatInr(val, showSign = false) {
    const abs = Math.abs(Number(val) || 0);
    const formatted = abs.toLocaleString('en-IN', { maximumFractionDigits: 0 });
    if (val < 0) return `-₹${formatted}`;
    if (showSign && val > 0) return `+₹${formatted}`;
    return `₹${formatted}`;
  }

  // Shareable anonymised Discipline Receipt (Canvas -> PNG)
  // STRICT: NO instrument names and NO P&L totals — only rule-kept % and leak categories.
  function renderDisciplineReceipt(canvas, analysis, replay) {
    const nativeFillText = canvas.getContext('2d').fillText;
    const i18n = global.KysmacI18n;
    if (i18n && i18n.lang !== 'en') {
      const c = canvas.getContext('2d');
      const indicFonts = { ta: 'Noto Sans Tamil', hi: 'Noto Sans Devanagari', te: 'Noto Sans Telugu', kn: 'Noto Sans Kannada', ml: 'Noto Sans Malayalam' };
      const indicFont = indicFonts[i18n.lang] || 'Noto Sans Tamil';
      c.fillText = function (text, x, y) {
        const translated = i18n.t(text);
        if (translated !== String(text)) {
          const oldFont = c.font;
          c.font = oldFont + ', "' + indicFont + '", sans-serif';
          const left = x;
          let width = canvas.width - 72 - left;
          if (x === canvas.width - 222) width = 138;
          if (x === canvas.width - 166) width = 70;
          nativeFillText.call(c, translated, x, y, Math.max(30, width));
          c.font = oldFont;
        } else {
          nativeFillText.call(c, text, x, y);
        }
      };
      try {
        return renderReceiptContent(canvas, analysis, replay);
      } finally {
        delete c.fillText;
      }
    }
    return renderReceiptContent(canvas, analysis, replay);
  }

  function renderReceiptContent(canvas, analysis, replay) {
    const W = 760;
    const H = 920;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#090A0D';
    ctx.fillRect(0, 0, W, H);

    // Subtle border card
    ctx.fillStyle = '#11141B';
    roundRect(ctx, 36, 36, W - 72, H - 72, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Brand mark (K)
    ctx.fillStyle = '#13161E';
    roundRect(ctx, 72, 74, 46, 46, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.stroke();
    ctx.fillStyle = '#F7F6F2';
    ctx.fillRect(83, 84, 6, 26);
    ctx.fillStyle = '#D4A853';
    ctx.fillRect(83, 107, 6, 3);
    ctx.beginPath();
    ctx.moveTo(91, 97);
    ctx.lineTo(104, 84);
    ctx.lineTo(110, 84);
    ctx.lineTo(96, 98);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F7F6F2';
    ctx.beginPath();
    ctx.moveTo(94, 96);
    ctx.lineTo(110, 110);
    ctx.lineTo(103, 110);
    ctx.lineTo(90, 99);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F7F6F2';
    ctx.font = '800 22px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText('KYSMAC', 132, 100);
    ctx.fillStyle = '#8A91A3';
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText('DISCIPLINE SCORE RECEIPT', 132, 118);

    // Date pill
    ctx.fillStyle = 'rgba(212, 168, 83, 0.14)';
    roundRect(ctx, W - 236, 78, 164, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#D4A853';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText('100% ON-DEVICE CHECK', W - 222, 98);

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(72, 146);
    ctx.lineTo(W - 72, 146);
    ctx.stroke();

    // Big Rule-Kept %
    ctx.fillStyle = '#8A91A3';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText('RULE-KEPT RATE (UNDER YOUR CONFIGURED RULES)', 72, 186);

    ctx.fillStyle = '#D4A853';
    ctx.font = '800 76px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText(`${replay.ruleKeptPct}%`, 72, 268);

    ctx.fillStyle = '#A8AEBD';
    ctx.font = '400 16px Inter, sans-serif';
    ctx.fillText(
      `${replay.keptCount} of ${replay.totalTrades} trades stayed inside your rules across ${analysis.daysCount} session(s).`,
      72,
      306
    );
    ctx.fillStyle = '#8A91A3';
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText('NO INSTRUMENT NAMES · NO P&L TOTALS · SHAREABLE SUMMARY', 72, 334);

    // Progress bar
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, 72, 356, W - 144, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#D4A853';
    roundRect(ctx, 72, 356, Math.max(12, ((W - 144) * replay.ruleKeptPct) / 100), 12, 6);
    ctx.fill();

    // Leak categories section
    ctx.fillStyle = '#F7F6F2';
    ctx.font = '700 16px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText('Habit Categories Detected (Anonymised)', 72, 418);

    let y = 446;
    const activeLeaks = analysis.leaks.filter((l) => l.trades > 0 && l.key !== 'cost_bleed').slice(0, 4);
    const listToShow = activeLeaks.length ? activeLeaks : analysis.leaks.slice(0, 4);

    for (const l of listToShow) {
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      roundRect(ctx, 72, y, W - 144, 68, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.stroke();

      ctx.fillStyle = '#F7F6F2';
      ctx.font = '600 15px Inter, sans-serif';
      const cleanLabel = l.label.replace(/\(.*?\)/, '').trim();
      ctx.fillText(cleanLabel, 92, y + 29);

      ctx.fillStyle = '#8A91A3';
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillText(`${l.trades} trades flagged (${l.pctTrades}% of sample)`, 92, y + 50);

      // Status pill
      const severity = l.pctTrades >= 25 ? 'HIGH' : l.pctTrades >= 10 ? 'MODERATE' : 'LOW';
      ctx.fillStyle = severity === 'HIGH' ? 'rgba(239,68,68,0.16)' : 'rgba(212,168,83,0.16)';
      roundRect(ctx, W - 186, y + 20, 96, 26, 13);
      ctx.fill();
      ctx.fillStyle = severity === 'HIGH' ? '#F87171' : '#D4A853';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(severity, W - 166, y + 37);

      y += 82;
    }

    // Footer disclaimer
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(72, H - 122);
    ctx.lineTo(W - 72, H - 122);
    ctx.stroke();

    ctx.fillStyle = '#8A91A3';
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText('kysmac.com · Kysmac Technologies · UDYAM-TN-13-0045431', 72, H - 92);
    ctx.font = '400 12px Inter, sans-serif';
    ctx.fillText('Behavioural self-check generated locally in browser. Not SEBI-registered. Not investment advice.', 72, H - 68);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Bundled illustrative Indian F&O sample CSV (Zerodha Console tradebook format)
  const SAMPLE_ZERODHA_CSV = [
    'symbol,trade_type,quantity,price,trade_id,order_id,order_execution_time,segment,charges',
    'NIFTY26DEC24500CE,buy,150,142.00,T101,O101,2026-12-10 09:20:00,FO,65',
    'NIFTY26DEC24500CE,sell,150,176.00,T102,O102,2026-12-10 09:42:00,FO,65',
    'BANKNIFTY26DEC52000PE,buy,60,210.00,T103,O103,2026-12-10 10:05:00,FO,72',
    'BANKNIFTY26DEC52000PE,sell,60,268.00,T104,O104,2026-12-10 10:34:00,FO,72',
    'NIFTY26DEC24500CE,buy,150,180.00,T105,O105,2026-12-10 11:48:00,FO,65',
    'NIFTY26DEC24500CE,sell,150,154.00,T106,O106,2026-12-10 12:04:00,FO,65',
    'NIFTY26DEC24500CE,buy,225,152.00,T107,O107,2026-12-10 12:08:00,FO,85',
    'NIFTY26DEC24500CE,sell,225,126.00,T108,O108,2026-12-10 12:22:00,FO,85',
    'NIFTY26DEC24500CE,buy,300,124.00,T109,O109,2026-12-10 12:24:00,FO,98',
    'NIFTY26DEC24500CE,buy,300,123.50,T110,O110,2026-12-10 12:24:03,FO,98',
    'NIFTY26DEC24500CE,sell,300,104.00,T111,O111,2026-12-10 12:41:00,FO,98',
    'NIFTY26DEC24500CE,sell,300,102.00,T112,O112,2026-12-10 12:42:00,FO,98',
    'BANKNIFTY26DEC52000CE,buy,90,195.00,T201,O201,2026-12-11 09:26:00,FO,75',
    'BANKNIFTY26DEC52000CE,sell,90,248.00,T202,O202,2026-12-11 09:58:00,FO,75',
    'NIFTY26DEC24600PE,buy,150,132.00,T203,O203,2026-12-11 10:20:00,FO,65',
    'NIFTY26DEC24600PE,sell,150,162.00,T204,O204,2026-12-11 10:49:00,FO,65',
    'BANKNIFTY26DEC52000CE,buy,90,240.00,T205,O205,2026-12-11 14:12:00,FO,75',
    'BANKNIFTY26DEC52000CE,sell,90,185.00,T206,O206,2026-12-11 14:28:00,FO,75',
    'BANKNIFTY26DEC52000CE,buy,150,182.00,T207,O207,2026-12-11 14:32:00,FO,92',
    'BANKNIFTY26DEC52000CE,buy,150,181.00,T208,O208,2026-12-11 14:32:04,FO,92',
    'BANKNIFTY26DEC52000CE,sell,150,138.00,T209,O209,2026-12-11 14:52:00,FO,92',
    'BANKNIFTY26DEC52000CE,sell,150,134.00,T210,O210,2026-12-11 14:54:00,FO,92',
    'NIFTY26DEC24600CE,buy,225,112.00,T211,O211,2026-12-11 15:02:00,FO,85',
    'NIFTY26DEC24600CE,sell,225,84.00,T212,O212,2026-12-11 15:18:00,FO,85',
  ].join('\n');

  global.KysmacLeakEngine = {
    BROKER_PRESETS,
    SAMPLE_ZERODHA_CSV,
    parseCsvText,
    detectPreset,
    buildTradesFromFills,
    buildTradesFromRoundTrips,
    analyzeTrades,
    replayRules,
    formatInr,
    renderDisciplineReceipt,
  };
})(window);
