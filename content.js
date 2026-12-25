/**
 * IRCTC Fast Tatkal Assistant — Original NGeT Content Script (Manifest V3)
 * Runs inside your regular desktop Chrome browser (no Playwright/WebDriver).
 * Automates form filling and pauses cleanly for manual CAPTCHA, Continue (default), OTP, and Payment.
 */

const STATION_ALIASES = {
  JHANSI: 'VGLJ',
  JHS: 'VGLJ',
  'JHANSI JN': 'VGLJ',
  BANGALORE: 'SBC',
  BENGALURU: 'SBC',
  'KSR BENGALURU': 'SBC',
  YESVANTPUR: 'YPR',
  DELHI: 'NDLS',
  'NEW DELHI': 'NDLS',
  MUMBAI: 'CSMT',
  HYDERABAD: 'SC',
  CHENNAI: 'MAS',
  PUNE: 'PUNE',
  KOLKATA: 'HWH',
  BHOPAL: 'BPL',
  GWALIOR: 'GWL',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getNowIST() {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  return new Date(utcMs + 5.5 * 3600_000);
}

function resolveStation(raw) {
  const s = String(raw || '').trim().toUpperCase();
  return STATION_ALIASES[s] || s;
}

function getJourneyDateDDMMYYYY(cfg) {
  if (!cfg.autoTatkalDate && cfg.journeyDate && /^\d{4}-\d{2}-\d{2}$/.test(cfg.journeyDate)) {
    const [yyyy, mm, dd] = cfg.journeyDate.split('-');
    return `${dd}/${mm}/${yyyy}`;
  }
  const ist = getNowIST();
  ist.setDate(ist.getDate() + 1);
  const dd = String(ist.getDate()).padStart(2, '0');
  const mm = String(ist.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${ist.getFullYear()}`;
}

function isVisible(el) {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return false;
  const s = getComputedStyle(el);
  return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) !== 0;
}

function setAngularInputValue(input, value) {
  input.focus();
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
  if (setter) setter.call(input, value);
  else input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function playBeep(pattern = 'alert') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes =
      pattern === 'success'
        ? [
            [523.25, 0, 0.12],
            [659.25, 0.13, 0.12],
            [783.99, 0.26, 0.22],
          ]
        : [
            [880, 0, 0.12],
            [1046.5, 0.15, 0.16],
          ];
    for (const [freq, start, dur] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.18, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur);
    }
  } catch {
    // Audio blocked before gesture
  }
}

function updateHud(title, message, tone = 'info') {
  let el = document.getElementById('__tatkal_ext_hud__');
  if (!el) {
    el = document.createElement('div');
    el.id = '__tatkal_ext_hud__';
    el.style.cssText = [
      'position:fixed',
      'bottom:14px',
      'right:14px',
      'z-index:2147483647',
      'max-width:340px',
      'padding:10px 14px',
      'border-radius:10px',
      'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif',
      'font-size:12.5px',
      'line-height:1.35',
      'color:#fff',
      'box-shadow:0 8px 24px rgba(0,0,0,0.35)',
      'pointer-events:none',
    ].join(';');
    document.body.appendChild(el);
  }
  const palette = {
    info: { bg: '#0f172a', border: '#38bdf8' },
    action: { bg: '#9a3412', border: '#fb923c' },
    success: { bg: '#14532d', border: '#4ade80' },
    warn: { bg: '#713f12', border: '#facc15' },
  }[tone] || { bg: '#0f172a', border: '#38bdf8' };

  el.style.background = palette.bg;
  el.style.border = `2px solid ${palette.border}`;
  el.innerHTML =
    `<div style="font-weight:700;font-size:11px;letter-spacing:0.4px;text-transform:uppercase;opacity:0.9">${title}</div>` +
    `<div style="margin-top:3px;font-weight:600">${message}</div>`;
}

function highlightElement(el) {
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.style.outline = '4px solid #f97316';
  el.style.boxShadow = '0 0 0 6px rgba(249, 115, 22, 0.35)';
  if (typeof el.focus === 'function') el.focus();
}

function findButtonByText(regex, root = document) {
  const btns = Array.from(root.querySelectorAll('button, a, span.btn'));
  return btns.find((b) => isVisible(b) && regex.test((b.innerText || '').trim()));
}

function dismissPopups() {
  for (const rx of [/^English$/i, /^OK$/i, /^I Agree$/i, /^Yes$/i]) {
    const btns = Array.from(document.querySelectorAll('button, a, span.btn'));
    const btn = btns.find((b) => {
      if (!isVisible(b) || !rx.test((b.innerText || '').trim())) return false;
      // Never dismiss the Fare Summary bar on psgninput
      const containerText = (b.closest('div, section, p-dialog, .modal')?.innerText || '');
      if (/Fare Summary|Ticket Fare|Total Fare/i.test(containerText)) return false;
      return true;
    });
    if (btn) {
      btn.click();
      return true;
    }
  }
  return false;
}

function isLoggedIn(cfg) {
  const txt = document.body?.innerText || '';
  if (/\bMY ACCOUNT\b/i.test(txt) || /Last Transaction Detail/i.test(txt) || /\bLogout\b/i.test(txt)) {
    return true;
  }
  if (cfg.username && new RegExp(`Welcome\\s+.*${cfg.username}`, 'i').test(txt)) return true;
  return false;
}

async function waitForSelector(fn, timeoutMs = 12000, intervalMs = 200) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const res = fn();
    if (res) return res;
    await sleep(intervalMs);
  }
  return null;
}

// ============================================================================
// STEP 1: Login Helper (auto-fills credentials if saved, pauses for CAPTCHA)
// ============================================================================
async function handleLogin(cfg) {
  if (isLoggedIn(cfg)) return true;
  if (!cfg.username || !cfg.password) {
    updateHud('Step 1 — Login', 'Log into IRCTC manually (or save credentials in extension popup).', 'action');
    return false;
  }

  // Open login modal if not already open
  let userEl = document.querySelector('input[formcontrolname="userid"]');
  if (!isVisible(userEl)) {
    const loginTrigger = findButtonByText(/LOGIN/i);
    if (loginTrigger) loginTrigger.click();
    userEl = await waitForSelector(() => {
      const el = document.querySelector('input[formcontrolname="userid"]');
      return isVisible(el) ? el : null;
    }, 6000);
  }
  if (!userEl) return false;

  const passEl = document.querySelector('input[formcontrolname="password"]');
  setAngularInputValue(userEl, cfg.username);
  if (passEl) setAngularInputValue(passEl, cfg.password);

  await sleep(600);
  const captchaEl = document.querySelector('input#captcha, input[formcontrolname="captcha"]');
  if (isVisible(captchaEl)) {
    highlightElement(captchaEl);
    playBeep('alert');
    updateHud('ACTION: LOGIN CAPTCHA', 'Type Login CAPTCHA and press Enter / SIGN IN.', 'action');
    return false;
  }

  const signInBtn = findButtonByText(/^SIGN IN$/i);
  if (signInBtn) {
    signInBtn.click();
    updateHud('Signing In...', 'Waiting for IRCTC login...', 'info');
  }
  return false;
}

// ============================================================================
// STEP 2: Train Search Form (/nget/train-search)
// ============================================================================
let searchSubmittedForSession = false;

async function fillStationAutocomplete(input, stationCode) {
  for (let attempt = 0; attempt < 2; attempt++) {
    input.click();
    input.focus();
    setAngularInputValue(input, stationCode);
    input.dispatchEvent(new KeyboardEvent('keyup', { key: stationCode.slice(-1), bubbles: true }));
    await sleep(300);

    const exactCodeRx = new RegExp(`-\\s*${stationCode}\\b`, 'i');
    const opt = await waitForSelector(() => {
      const items = Array.from(document.querySelectorAll('ul[role="listbox"] li, .ui-autocomplete-items li'));
      const visible = items.filter((li) => isVisible(li));
      return (
        visible.find((li) => exactCodeRx.test(li.innerText || '')) ||
        visible.find((li) => (li.innerText || '').toUpperCase().includes(stationCode))
      );
    }, 6000);

    if (opt) {
      opt.click();
      await sleep(350);
      if ((input.value || '').includes('-')) return true;
    }
  }
  return false;
}

async function handleTrainSearch(cfg) {
  if (searchSubmittedForSession) return;
  if (!isLoggedIn(cfg)) {
    await handleLogin(cfg);
    return;
  }

  const fromCode = resolveStation(cfg.fromStation);
  const toCode = resolveStation(cfg.toStation);
  const dateStr = getJourneyDateDDMMYYYY(cfg);

  const acInputs = Array.from(document.querySelectorAll('p-autocomplete input')).filter(isVisible);
  if (acInputs.length < 2) return;

  searchSubmittedForSession = true;
  updateHud('Step 2 — Search Form', `${fromCode} → ${toCode} | ${dateStr} | ${cfg.quota}`, 'info');

  await fillStationAutocomplete(acInputs[0], fromCode);
  await fillStationAutocomplete(acInputs[1], toCode);

  // Journey Date — use PrimeNG calendar popup natively so Angular FormControl always updates!
  const dateInput = document.querySelector('p-calendar input');
  if (isVisible(dateInput)) {
    const [ddStr, mmStr, yyyyStr] = dateStr.split('/');
    const targetDay = String(Number(ddStr));
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const targetMon = months[Number(mmStr) - 1];

    dateInput.click();
    await sleep(300);

    for (let step = 0; step < 6; step++) {
      const titleEl = document.querySelector('.ui-datepicker-title, .p-datepicker-title');
      const titleTxt = titleEl ? titleEl.innerText : '';
      if (new RegExp(targetMon, 'i').test(titleTxt) && titleTxt.includes(yyyyStr)) {
        break;
      }
      const nextBtn = document.querySelector('a.ui-datepicker-next, [aria-label="Next month"], .p-datepicker-next');
      if (nextBtn && isVisible(nextBtn)) {
        nextBtn.click();
        await sleep(200);
      } else {
        break;
      }
    }

    const dayCells = Array.from(
      document.querySelectorAll('td:not(.ui-datepicker-other-month):not(.ui-state-disabled) a, td:not(.ui-datepicker-other-month):not(.ui-state-disabled) span')
    );
    const matchDay = dayCells.find((el) => isVisible(el) && (el.innerText || '').trim() === targetDay);
    if (matchDay) {
      matchDay.click();
      await sleep(250);
    } else {
      // Fallback to direct input
      setAngularInputValue(dateInput, dateStr);
      dateInput.blur();
      await sleep(200);
    }
  }

  // Quota dropdown (click .ui-dropdown trigger so PrimeNG always opens reliably)
  const quotaDd = document.querySelector('#journeyQuota, p-dropdown[formcontrolname="journeyQuota"]');
  if (isVisible(quotaDd)) {
    const trigger = quotaDd.querySelector('.ui-dropdown, .ui-dropdown-trigger, [role="button"]') || quotaDd;
    trigger.click();
    const quotaOpt = await waitForSelector(() => {
      const items = Array.from(document.querySelectorAll('li[role="option"], .ui-dropdown-item, p-dropdownitem li'));
      return items.find((li) => isVisible(li) && (li.innerText || '').trim().toUpperCase() === cfg.quota.toUpperCase());
    }, 4500);
    if (quotaOpt) {
      quotaOpt.click();
      await sleep(300);
    }
  }

  // Click Search Trains
  const searchBtn = document.querySelector('button.search_btn') || findButtonByText(/Search Trains/i);
  if (searchBtn) {
    searchBtn.click();
    updateHud('Searching Trains...', `${fromCode} → ${toCode} (${cfg.quota})`, 'info');
  }
}

// ============================================================================
// STEP 3: Train List (/nget/booking/train-list) — Tatkal Countdown + 3A/2A Book
// ============================================================================
let trainListHandled = false;

async function waitForTatkalTrigger(cfg) {
  if (!cfg.waitForTatkalOpen) return;
  if (cfg.quota !== 'TATKAL' && cfg.quota !== 'PREMIUM TATKAL') return;

  const [hh, mm, ss] = (cfg.tatkalTriggerTime || '10:00:00').split(':').map(Number);
  const nowIST = getNowIST();
  const target = new Date(nowIST);
  target.setHours(hh, mm, ss, 150);

  const diff = target.getTime() - nowIST.getTime();
  if (diff <= 0 || diff > 3 * 3600_000) return;

  while (true) {
    const rem = target.getTime() - getNowIST().getTime();
    if (rem <= 0) break;
    const sec = Math.ceil(rem / 1000);
    const fmt = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    updateHud(`Tatkal Countdown (${cfg.tatkalTriggerTime} IST)`, `Checking seats in ${fmt}...`, sec <= 10 ? 'action' : 'warn');
    if (sec === 5) playBeep('alert');
    await sleep(rem > 2000 ? 300 : 50);
  }
}

function isBookableStatus(text, cfg) {
  const u = text.toUpperCase();
  if (u.includes('NOT AVAILABLE') || u.includes('REGRET') || u.includes('DEPARTED') || u.includes('CANCELLED')) {
    return false;
  }
  if (u.includes('AVAILABLE') || u.includes('CURR_AVBL')) return true;
  if (u.includes('RAC')) return Boolean(cfg.allowRac);
  if (u.includes('WL')) return Boolean(cfg.allowWaitlist);
  return false;
}

async function handleTrainList(cfg) {
  if (trainListHandled) return;
  const cards = Array.from(document.querySelectorAll('app-train-avl-enq'));
  if (cards.length === 0) return;

  trainListHandled = true;
  await waitForTatkalTrigger(cfg);

  const fromCode = resolveStation(cfg.fromStation);
  const toCode = resolveStation(cfg.toStation);
  const classes = (cfg.travelClasses || '3A,2A')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const wantedTrains = (cfg.trainNumbers || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  // Order cards: configured trains first, else exact FROM -> TO matches first
  let ordered = [];
  if (wantedTrains.length > 0) {
    for (const num of wantedTrains) {
      const found = cards.find((c) => c.innerText.includes(num));
      if (found && !ordered.includes(found)) ordered.push(found);
    }
  }
  if (ordered.length === 0) {
    const exact = cards.filter((c) => {
      const t = c.innerText.toUpperCase();
      return t.includes(fromCode) && t.includes(toCode);
    });
    const rest = cards.filter((c) => !exact.includes(c));
    ordered = [...exact, ...rest];
  }

  for (const card of ordered) {
    const trainMatch = card.innerText.match(/\((\d{5})\)/);
    const label = trainMatch ? `Train ${trainMatch[1]}` : 'Train';

    for (const cls of classes) {
      const rx = new RegExp(`\\(${cls}\\)`);
      const candidates = Array.from(card.querySelectorAll('.pre-avl, td, strong')).filter(
        (el) => isVisible(el) && rx.test(el.innerText || '')
      );
      const classBox = candidates[candidates.length - 1];
      if (!classBox) continue;

      updateHud('Step 3 — Checking Seats', `${label} (${cls})...`, 'info');

      // Click class box ONCE (never double-click — IRCTC redirects to /nget/error on double clicks!)
      classBox.scrollIntoView({ block: 'center' });
      classBox.click();

      // Build exact journey date label (e.g. "23 Dec") so we NEVER accidentally click a later alternate date!
      const [ddStr, mmStr] = getJourneyDateDDMMYYYY(cfg).split('/');
      const targetDayNum = String(Number(ddStr));
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const targetMon = months[Number(mmStr) - 1];
      const exactDateRx = new RegExp(`\\b0?${targetDayNum}\\s+${targetMon}\\b`, 'i');

      let avlCell = await waitForSelector(() => {
        if (!location.href.includes('/train-list')) return 'NAVIGATED';
        const cells = Array.from(card.querySelectorAll('td.link .pre-avl, td.link, .pre-avl, td')).filter((el) => {
          if (!isVisible(el)) return false;
          const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
          return (
            t.length > 0 &&
            t.length < 60 &&
            /AVAILABLE-|CURR_AVBL|RAC\d|WL\d|REGRET|NOT AVAILABLE|TRAIN DEPARTED/i.test(t)
          );
        });
        if (cells.length === 0) return null;
        // STRICTLY match the requested journey date cell — NEVER fall back to future dates like 20 Jan / 27 Jan!
        const exactCell = cells.find((el) => exactDateRx.test((el.innerText || '').replace(/\s+/g, ' ')));
        return exactCell || 'WRONG_DATE_ONLY';
      }, 6000);

      if (avlCell === 'NAVIGATED' || !location.href.includes('/train-list')) return;
      if (avlCell === 'WRONG_DATE_ONLY') {
        await sleep(500);
        continue;
      }

      // Only retry ONCE if IRCTC explicitly said "Booking not yet started" right at 10:00:00
      if (!avlCell && /Booking not yet started/i.test(document.body?.innerText || '')) {
        dismissPopups();
        await sleep(1000);
        classBox.click();
        avlCell = await waitForSelector(() => {
          const cells = Array.from(card.querySelectorAll('td.link .pre-avl, td.link, .pre-avl, td')).filter((el) => {
            if (!isVisible(el)) return false;
            const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
            return (
              t.length > 0 &&
              t.length < 60 &&
              /AVAILABLE-|CURR_AVBL|RAC\d|WL\d|REGRET|NOT AVAILABLE|TRAIN DEPARTED/i.test(t)
            );
          });
          if (cells.length === 0) return null;
          return cells.find((el) => exactDateRx.test((el.innerText || '').replace(/\s+/g, ' '))) || 'WRONG_DATE_ONLY';
        }, 5000);
        if (avlCell === 'WRONG_DATE_ONLY') continue;
      }

      if (avlCell && avlCell !== 'NAVIGATED') {
        const statusText = avlCell.innerText.replace(/\s+/g, ' ').trim();
        if (isBookableStatus(statusText, cfg)) {
          // Click the selectable date cell ONCE (never double-click)
          const dateTd = avlCell.closest('td.link, td') || avlCell;
          const innerBox = dateTd.querySelector('.pre-avl') || avlCell;
          innerBox.click();

          // Wait for "Book Now" to become enabled (IRCTC removes "disable-book" class once a date cell is selected)
          const armedBookBtn = await waitForSelector(() => {
            const btn = Array.from(card.querySelectorAll('button')).find(
              (b) => isVisible(b) && /Book Now/i.test(b.innerText || '')
            );
            if (!btn) return null;
            const isDisabled =
              btn.disabled ||
              btn.classList.contains('disable-book') ||
              btn.getAttribute('aria-disabled') === 'true';
            return isDisabled ? null : btn;
          }, 1500);

          const bookBtn =
            armedBookBtn ||
            (await (async () => {
              // Fallback: click the <td> itself once if inner .pre-avl didn't trigger Angular selection
              dateTd.click();
              return waitForSelector(() => {
                const btn = Array.from(card.querySelectorAll('button')).find(
                  (b) => isVisible(b) && /Book Now/i.test(b.innerText || '')
                );
                if (!btn) return null;
                const isDisabled =
                  btn.disabled ||
                  btn.classList.contains('disable-book') ||
                  btn.getAttribute('aria-disabled') === 'true';
                return isDisabled ? null : btn;
              }, 1500);
            })());

          if (bookBtn) {
            bookBtn.click();
            updateHud('Booking!', `${label} (${cls}) — ${statusText}`, 'success');
            await sleep(600);
            dismissPopups();
            return;
          }

          updateHud(
            'Click Date & Book Now',
            `Found ${statusText} on ${label} (${cls}) — click the date box & Book Now!`,
            'action'
          );
          playBeep('alert');
          return;
        }
      }

      // Gentle spacing before checking next class/train so IRCTC doesn't flag rapid clicks
      await sleep(900);
    }
  }

  playBeep('alert');
  updateHud('Manual Train Selection', 'No confirmed 3A/2A found. Click any class & Book Now — autofill resumes on Passenger page!', 'action');
}

// ============================================================================
// STEP 4: Passenger Details (/nget/booking/psgninput)
// ============================================================================
let paxFilled = false;

function setCheckboxByText(labelSubstring, desired) {
  const labels = Array.from(document.querySelectorAll('label'));
  const lbl = labels.find((l) => isVisible(l) && l.innerText.includes(labelSubstring));
  if (!lbl) return;
  const forId = lbl.getAttribute('for');
  const cb = forId ? document.getElementById(forId) : lbl.querySelector('input[type="checkbox"]');
  if (cb && cb.checked !== desired) {
    lbl.click();
  } else if (!cb && desired) {
    lbl.click();
  }
}

async function handlePassengerDetails(cfg) {
  if (paxFilled) return;
  const firstInput = document.querySelector(
    'app-passenger p-autocomplete input, input[placeholder*="Full Name" i]'
  );
  if (!isVisible(firstInput)) return;

  paxFilled = true;
  const passengers = cfg.passengers || [];
  updateHud('Step 4 — Passenger Details', `Filling ${passengers.length} passenger(s) & preferences...`, 'info');

  for (let i = 0; i < passengers.length; i++) {
    const pax = passengers[i];
    if (i > 0) {
      const addBtn = findButtonByText(/\+?\s*Add Passenger/i);
      if (addBtn) {
        addBtn.click();
        await sleep(300);
      }
    }

    const nameInputs = Array.from(
      document.querySelectorAll('app-passenger p-autocomplete input, input[placeholder*="Full Name" i]')
    ).filter(isVisible);
    const nameEl = nameInputs[i];
    if (!nameEl) continue;

    if (pax.fromMasterList) {
      const nameRx = new RegExp(pax.name.trim().replace(/\s+/g, '\\s+'), 'i');
      nameEl.click();
      nameEl.focus();

      let items = await waitForSelector(() => {
        const list = Array.from(document.querySelectorAll('ul[role="listbox"] li, .ui-autocomplete-items li')).filter(
          (li) => isVisible(li) && nameRx.test(li.innerText || '')
        );
        return list.length > 0 ? list : null;
      }, 2500);

      // If clicking alone didn't open the Master List dropdown, type first 5 chars to trigger it
      if (!items) {
        setAngularInputValue(nameEl, pax.name.trim().slice(0, 5));
        items = await waitForSelector(() => {
          const list = Array.from(document.querySelectorAll('ul[role="listbox"] li, .ui-autocomplete-items li')).filter(
            (li) => isVisible(li) && nameRx.test(li.innerText || '')
          );
          return list.length > 0 ? list : null;
        }, 2500);
      }

      if (items && items.length > 0) {
        // Prefer Aadhaar-verified entry (green tick icon inside li)
        const verified = items.find((li) => li.querySelector('i, svg, span.fa, img'));
        (verified || items[0]).click();
        await sleep(300);
        continue;
      }

      highlightElement(nameEl);
      playBeep('alert');
      updateHud('Select Master List', `Pick "${pax.name}" from the dropdown manually.`, 'action');
      return;
    }

    setAngularInputValue(nameEl, pax.name);
    const ageEls = Array.from(document.querySelectorAll('input[formcontrolname="passengerAge"]')).filter(isVisible);
    if (ageEls[i] && pax.age) setAngularInputValue(ageEls[i], String(pax.age));

    const genderEls = Array.from(document.querySelectorAll('select[formcontrolname="passengerGender"]')).filter(isVisible);
    if (genderEls[i] && pax.gender) {
      genderEls[i].value = pax.gender;
      genderEls[i].dispatchEvent(new Event('change', { bubbles: true }));
    }

    const berthEls = Array.from(document.querySelectorAll('select[formcontrolname="passengerBerthChoice"]')).filter(isVisible);
    if (berthEls[i] && pax.berth) {
      berthEls[i].value = pax.berth;
      berthEls[i].dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  // Other Preferences checkboxes
  if (cfg.considerAutoUpgrade) setCheckboxByText('Consider for Auto Upgradation', true);
  if (cfg.bookOnlyConfirmBerths) setCheckboxByText('Book only if confirm berths are allotted', true);

  // Reservation Choice (e.g., Book only if at least 1 lower berth is allotted)
  if (cfg.reservationChoice) {
    const choiceRxMap = {
      '1_LB': /at least 1 lower berth/i,
      '2_LB': /2 lower berths/i,
      SAME_COACH: /all berths are allotted in same coach/i,
    };
    const choiceRx = choiceRxMap[cfg.reservationChoice];
    if (choiceRx) {
      const nativeSelect = Array.from(document.querySelectorAll('select')).find((sel) => {
        if (!isVisible(sel)) return false;
        return Array.from(sel.options).some((opt) => choiceRx.test(opt.text || ''));
      });
      if (nativeSelect) {
        const opt = Array.from(nativeSelect.options).find((o) => choiceRx.test(o.text || ''));
        if (opt && nativeSelect.value !== opt.value) {
          nativeSelect.value = opt.value;
          nativeSelect.dispatchEvent(new Event('change', { bubbles: true }));
          await sleep(150);
        }
      } else {
        const dd = Array.from(document.querySelectorAll('p-dropdown, .ui-dropdown')).find((el) => {
          if (!isVisible(el)) return false;
          const ctx = el.closest('div, section')?.innerText || '';
          return /Reservation Choice/i.test(ctx) || /allotted in same coach|lower berth/i.test(el.innerText || '');
        });
        if (dd) {
          const trigger = dd.querySelector('.ui-dropdown, .ui-dropdown-trigger, [role="button"]') || dd;
          trigger.click();
          const opt = await waitForSelector(() => {
            const items = Array.from(document.querySelectorAll('li[role="option"], .ui-dropdown-item, p-dropdownitem li'));
            return items.find((li) => isVisible(li) && choiceRx.test(li.innerText || ''));
          }, 2500);
          if (opt) {
            opt.click();
            await sleep(200);
          }
        }
      }
    }
  }

  // Travel Insurance
  const insRx = cfg.travelInsurance === 'no' ? /No, I don't want travel insurance/i : /Yes, and I accept/i;
  const insEl = Array.from(document.querySelectorAll('label, span')).find((el) => isVisible(el) && insRx.test(el.innerText || ''));
  if (insEl) insEl.click();

  // Payment Mode (BHIM/UPI vs Cards) — target PrimeNG p-radiobutton box/label directly
  const payRx = cfg.paymentMode === 'CARD' ? /Cards,\s*Net banking|Credit & Debit/i : /BHIM\/UPI/i;
  const radioContainers = Array.from(
    document.querySelectorAll('p-radiobutton, label, .ui-radiobutton')
  );
  const matchedRadio = radioContainers.find(
    (el) => isVisible(el) && payRx.test(el.innerText || '')
  );
  if (matchedRadio) {
    matchedRadio.scrollIntoView({ block: 'center' });
    const clickTarget =
      matchedRadio.querySelector('.ui-radiobutton-box, input[type="radio"], label') || matchedRadio;
    clickTarget.click();
    await sleep(150);
  } else {
    const payTextEl = Array.from(document.querySelectorAll('span, div')).find(
      (el) => isVisible(el) && el.children.length === 0 && payRx.test(el.innerText || '')
    );
    if (payTextEl) {
      payTextEl.scrollIntoView({ block: 'center' });
      const row = payTextEl.closest('div, label') || payTextEl;
      const box = row.querySelector('.ui-radiobutton-box, input[type="radio"]') || payTextEl;
      box.click();
    }
  }

  // Continue button: pause for user by default (autoClickContinue = false)
  const continueBtn = findButtonByText(/^Continue$/i);
  if (continueBtn) {
    if (cfg.autoClickContinue) {
      await sleep(1200);
      continueBtn.click();
      updateHud('Moving to Review...', 'Waiting for Review Journey page...', 'info');
    } else {
      highlightElement(continueBtn);
      playBeep('alert');
      updateHud('ACTION: CLICK CONTINUE', 'Master List, checkboxes & BHIM/UPI ready. Click Continue!', 'action');
    }
  }
}

// ============================================================================
// STEP 5 & 6: Review CAPTCHA + Payment Handoff
// ============================================================================
let reviewAlerted = false;
let paymentAlerted = false;

function handleReview() {
  if (reviewAlerted) return;
  const captchaEl = document.querySelector('input#captcha, input[formcontrolname="captcha"], input[placeholder*="Enter Captcha" i]');
  if (isVisible(captchaEl)) {
    reviewAlerted = true;
    highlightElement(captchaEl);
    playBeep('alert');
    updateHud('ACTION: REVIEW CAPTCHA', 'Type CAPTCHA (and Aadhaar OTP if asked) and click Continue.', 'action');
    return;
  }

  const otpEl = document.querySelector('input:not([type="checkbox"]):not([type="radio"])[placeholder*="OTP" i], input[formcontrolname*="otp" i]');
  if (isVisible(otpEl)) {
    reviewAlerted = true;
    highlightElement(otpEl);
    playBeep('alert');
    updateHud('ACTION: AADHAAR / OTP', 'Enter the OTP and click Continue.', 'action');
    return;
  }

  const continueBtn = findButtonByText(/^Continue$/i);
  if (continueBtn) {
    reviewAlerted = true;
    highlightElement(continueBtn);
    playBeep('alert');
    updateHud('Review Ready — No CAPTCHA!', 'Verify details & click Continue to go to Payment.', 'action');
  }
}

function handlePayment() {
  if (paymentAlerted) return;
  paymentAlerted = true;
  playBeep('success');
  updateHud('READY FOR PAYMENT!', 'Complete payment manually in this browser tab.', 'success');
}

// ============================================================================
// Main SPA Router Loop (watches IRCTC Angular route transitions cleanly)
// ============================================================================
let lastUrl = '';
let isTickRunning = false;
let loginClickedAt = 0;

// Reset step guards whenever user updates settings in the popup
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.irctcConfig) {
    searchSubmittedForSession = false;
    trainListHandled = false;
    paxFilled = false;
    reviewAlerted = false;
    paymentAlerted = false;
    loginClickedAt = 0;
  }
});

async function tick() {
  if (isTickRunning) return;
  isTickRunning = true;
  try {
    const { irctcConfig: cfg } = await chrome.storage.local.get('irctcConfig');
    if (!cfg || !cfg.enabled) return;

    const url = location.href;
    if (url !== lastUrl) {
      lastUrl = url;
      if (url.includes('/train-search')) {
        searchSubmittedForSession = false;
        trainListHandled = false;
        paxFilled = false;
        reviewAlerted = false;
        paymentAlerted = false;
      }
    }

    if (url.includes('/nget/train-search')) {
      dismissPopups();
      if (!isLoggedIn(cfg)) {
        // Don't re-click SIGN IN while login request is in flight (wait 5s between attempts)
        if (Date.now() - loginClickedAt > 5000) {
          loginClickedAt = Date.now();
          await handleLogin(cfg);
        }
      } else {
        await handleTrainSearch(cfg);
      }
    } else if (url.includes('/nget/booking/train-list')) {
      await handleTrainList(cfg);
    } else if (url.includes('/nget/booking/psgninput')) {
      await handlePassengerDetails(cfg);
    } else if (url.includes('/nget/booking/reviewBooking')) {
      handleReview();
    } else if (url.includes('/payment/')) {
      handlePayment();
    }
  } finally {
    isTickRunning = false;
  }
}

setInterval(() => {
  tick().catch((err) => console.warn('[IRCTC Assistant]', err));
}, 700);
