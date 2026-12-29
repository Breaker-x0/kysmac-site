(() => {
  // Mobile menu
  const menuBtn = document.getElementById('menuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (menuBtn && mobileDrawer) {
    menuBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    mobileDrawer.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Product showcase tabs
  const tabBtns = document.querySelectorAll('[data-tab-target]');
  const tabPanels = document.querySelectorAll('[data-tab-panel]');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab-target');
      tabBtns.forEach(b => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      tabPanels.forEach(p => {
        p.classList.toggle('active', p.getAttribute('data-tab-panel') === target);
      });
    });
  });

  // Onboarding 3-step interactive mock
  const stepBtns = document.querySelectorAll('[data-onboard-step]');
  const stepViews = document.querySelectorAll('[data-onboard-view]');
  stepBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const step = btn.getAttribute('data-onboard-step');
      stepBtns.forEach(b => b.classList.toggle('active', b === btn));
      stepViews.forEach(v => {
        v.style.display = v.getAttribute('data-onboard-view') === step ? 'block' : 'none';
      });
    });
  });

  // Indian Market Session-Adaptive Timeline
  const sessions = {
    open: {
      window: '09:15 – 09:45 IST · NSE Opening Volatility',
      instrument: 'Nifty 50 & Bank Nifty Options / NSE F&O',
      summary: 'Opening auctions carry wide bid-ask spreads and sudden 30–60 second wicks. Fixed tight stops get hunted immediately. Guard widens your initial stop buffer using live opening ATR and switches to normal trailing once liquidity settles.',
      slWidth: 82, slLabel: '1.8× ATR',
      tpWidth: 70, tpLabel: 'Scaled TP',
      trailWidth: 40, trailLabel: 'Delayed 3m',
      volTag: 'HIGH VOLATILITY · SPIKE FILTER ON'
    },
    morning: {
      window: '09:45 – 11:30 IST · Morning Trend Session',
      instrument: 'Nifty & Bank Nifty Futures / Options',
      summary: 'Liquidity deepens and directional moves establish. Auto Stop-Loss tightens to structural levels, Auto Take-Profit stages partial exits, and Smart Trailing steps up behind swing lows without choking the move.',
      slWidth: 52, slLabel: '1.1× ATR',
      tpWidth: 80, tpLabel: '1.8R – 2.5R',
      trailWidth: 72, trailLabel: 'Adaptive',
      volTag: 'DEEP LIQUIDITY · TREND TRAIL ACTIVE'
    },
    midday: {
      window: '11:30 – 13:30 IST · Mid-Day Chop & Theta Decay',
      instrument: 'NSE Options & Intraday Equities',
      summary: 'Range-bound chop and rapid option premium decay destroy overtraders. Guard tightens trailing stops to protect morning gains, or enforces your optional No-Trade Window so you keep what you earned before lunch.',
      slWidth: 34, slLabel: '0.8× ATR',
      tpWidth: 48, tpLabel: 'Tight TP',
      trailWidth: 88, trailLabel: 'Lock Gains',
      volTag: 'LOW FOLLOW-THROUGH · NO-TRADE OPTION'
    },
    close: {
      window: '14:30 – 15:30 IST · Closing Hour & Expiry Swings',
      instrument: 'Weekly Nifty / Bank Nifty Expiry',
      summary: 'Final-hour short covering and expiry gamma spikes can turn a green day red in minutes. Guard compresses your trailing distance automatically and enforces your hard daily stop before 15:15 square-off pressure.',
      slWidth: 44, slLabel: '1.0× ATR',
      tpWidth: 64, tpLabel: 'Fast Lock',
      trailWidth: 94, trailLabel: 'Gamma Tight',
      volTag: 'GAMMA RISK · HARD LOCK ARMED'
    },
    mcx: {
      window: '17:00 – 23:30 IST · MCX Evening Session (Optional)',
      instrument: 'MCX Commodity Contracts',
      summary: 'Evening commodity sessions react sharply to global macro releases. If you trade MCX, Guard applies a separate evening volatility profile and independent daily loss cap so equity profits are never risked after hours.',
      slWidth: 66, slLabel: '1.5× ATR',
      tpWidth: 74, tpLabel: '2.0R Cap',
      trailWidth: 64, trailLabel: 'Vol-Scaled',
      volTag: 'SEPARATE MCX PROFILE · ISOLATED CAP'
    }
  };

  const sessionBtns = document.querySelectorAll('[data-session]');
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

  sessionBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-session');
      const data = sessions[key];
      if (!data) return;
      sessionBtns.forEach(b => b.classList.toggle('active', b === btn));
      if (sWindow) sWindow.textContent = data.window;
      if (sInstrument) sInstrument.textContent = data.instrument;
      if (sSummary) sSummary.textContent = data.summary;
      if (sVolTag) sVolTag.textContent = data.volTag;
      if (barSL) barSL.style.width = data.slWidth + '%';
      if (barTP) barTP.style.width = data.tpWidth + '%';
      if (barTrail) barTrail.style.width = data.trailWidth + '%';
      if (valSL) valSL.textContent = data.slLabel;
      if (valTP) valTP.textContent = data.tpLabel;
      if (valTrail) valTrail.textContent = data.trailLabel;
    });
  });

  // FAQ Accordion
  document.querySelectorAll('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(isOpen));
    });
  });

  // Waitlist form (client validation + mailto fallback + 1-click copy)
  const form = document.getElementById('waitlistForm');
  const statusEl = document.getElementById('waitlistStatus');
  if (form && statusEl) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = (document.getElementById('wlEmail')?.value || '').trim();
      const broker = document.getElementById('wlBroker')?.value || 'Zerodha';
      const segment = document.getElementById('wlSegment')?.value || 'Nifty / Bank Nifty F&O';
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!emailOk) {
        statusEl.className = 'form-status show err';
        statusEl.textContent = 'Please enter a valid email address.';
        return;
      }

      const subject = encodeURIComponent('Kysmac Early Access Request');
      const bodyText = `Hi Kysmac Team,\n\nPlease add me to the Kysmac early access waitlist:\n- Email: ${email}\n- Broker: ${broker}\n- Focus: ${segment}\n`;
      const mailtoHref = `mailto:waitlist@kysmac.com?subject=${subject}&body=${encodeURIComponent(bodyText)}`;

      statusEl.className = 'form-status show ok';
      statusEl.innerHTML = `
        <strong>Almost done — confirm via email.</strong><br>
        Opening your mail app to send your request to <span class="mono">waitlist@kysmac.com</span>.
        <div style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap;">
          <a href="${mailtoHref}" class="btn btn-primary btn-sm">Open Mail App</a>
          <button type="button" id="copyWlBtn" class="btn btn-ghost btn-sm">Copy Details</button>
        </div>
      `;

      const copyBtn = document.getElementById('copyWlBtn');
      if (copyBtn && navigator.clipboard) {
        copyBtn.addEventListener('click', () => {
          navigator.clipboard.writeText(`To: waitlist@kysmac.com\n${bodyText}`);
          copyBtn.textContent = 'Copied ✓';
        });
      }

      window.location.href = mailtoHref;
    });
  }
})();
