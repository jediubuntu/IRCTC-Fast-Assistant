const DEFAULT_CONFIG = {
  enabled: true,
  fromStation: 'VGLJ',
  toStation: 'SBC',
  autoTatkalDate: true,
  journeyDate: '', // YYYY-MM-DD when autoTatkalDate is false
  quota: 'TATKAL',
  travelClasses: '3A,2A',
  trainNumbers: '',
  tatkalTriggerTime: '10:00:00',
  waitForTatkalOpen: true,
  considerAutoUpgrade: true,
  bookOnlyConfirmBerths: true,
  allowRac: true,
  allowWaitlist: false,
  autoClickContinue: false,
  reservationChoice: '',
  paymentMode: 'UPI',
  travelInsurance: 'yes',
  username: '',
  password: '',
  passengers: [
    {
      name: '',
      fromMasterList: true,
      age: '',
      gender: 'M',
    },
  ],
};

let currentPassengers = [];

function $(id) {
  return document.getElementById(id);
}

function renderPassengers() {
  const container = $('passengersList');
  container.innerHTML = '';

  currentPassengers.forEach((pax, idx) => {
    const div = document.createElement('div');
    div.className = 'pax-item';

    div.innerHTML = `
      <div class="pax-top">
        <label class="check-inline">
          <input type="checkbox" class="pax-master" ${pax.fromMasterList ? 'checked' : ''} />
          <span>Master List (Aadhaar verified)</span>
        </label>
        ${currentPassengers.length > 1 ? '<button type="button" class="btn-remove">Remove</button>' : ''}
      </div>
      <input type="text" class="pax-name" placeholder="Full Name" value="${(pax.name || '').replace(/"/g, '&quot;')}" />
      <div class="pax-fields" style="display: ${pax.fromMasterList ? 'none' : 'grid'}">
        <input type="number" class="pax-age" placeholder="Age" value="${pax.age || ''}" />
        <select class="pax-gender">
          <option value="M" ${pax.gender === 'M' ? 'selected' : ''}>Male</option>
          <option value="F" ${pax.gender === 'F' ? 'selected' : ''}>Female</option>
          <option value="T" ${pax.gender === 'T' ? 'selected' : ''}>Trans</option>
        </select>
        <select class="pax-berth">
          <option value="" ${!pax.berth ? 'selected' : ''}>No Pref</option>
          <option value="LB" ${pax.berth === 'LB' ? 'selected' : ''}>LB</option>
          <option value="MB" ${pax.berth === 'MB' ? 'selected' : ''}>MB</option>
          <option value="UB" ${pax.berth === 'UB' ? 'selected' : ''}>UB</option>
          <option value="SL" ${pax.berth === 'SL' ? 'selected' : ''}>SL</option>
          <option value="SU" ${pax.berth === 'SU' ? 'selected' : ''}>SU</option>
        </select>
      </div>
    `;

    const masterCb = div.querySelector('.pax-master');
    const fieldsEl = div.querySelector('.pax-fields');
    masterCb.addEventListener('change', () => {
      currentPassengers[idx].fromMasterList = masterCb.checked;
      fieldsEl.style.display = masterCb.checked ? 'none' : 'grid';
      autoSave();
    });

    div.querySelector('.pax-name').addEventListener('input', (e) => {
      currentPassengers[idx].name = e.target.value;
      autoSave();
    });
    div.querySelector('.pax-age').addEventListener('input', (e) => {
      currentPassengers[idx].age = e.target.value;
      autoSave();
    });
    div.querySelector('.pax-gender').addEventListener('change', (e) => {
      currentPassengers[idx].gender = e.target.value;
      autoSave();
    });
    div.querySelector('.pax-berth').addEventListener('change', (e) => {
      currentPassengers[idx].berth = e.target.value;
      autoSave();
    });

    const rmBtn = div.querySelector('.btn-remove');
    if (rmBtn) {
      rmBtn.addEventListener('click', () => {
        currentPassengers.splice(idx, 1);
        renderPassengers();
        autoSave();
      });
    }

    container.appendChild(div);
  });
}

function collectConfig() {
  return {
    enabled: $('enabled').checked,
    fromStation: $('fromStation').value.trim() || 'VGLJ',
    toStation: $('toStation').value.trim() || 'SBC',
    autoTatkalDate: $('autoTatkalDate').checked,
    journeyDate: $('journeyDate').value,
    quota: $('quota').value,
    travelClasses: $('travelClasses').value.trim() || '3A,2A',
    trainNumbers: $('trainNumbers').value.trim(),
    tatkalTriggerTime: $('tatkalTriggerTime').value.trim() || '10:00:00',
    waitForTatkalOpen: $('waitForTatkalOpen').checked,
    considerAutoUpgrade: $('considerAutoUpgrade').checked,
    bookOnlyConfirmBerths: $('bookOnlyConfirmBerths').checked,
    allowRac: $('allowRac').checked,
    allowWaitlist: $('allowWaitlist').checked,
    autoClickContinue: $('autoClickContinue').checked,
    reservationChoice: $('reservationChoice').value,
    paymentMode: $('paymentMode').value,
    travelInsurance: $('travelInsurance').value,
    username: $('username').value.trim(),
    password: $('password').value,
    passengers: currentPassengers.filter((p) => p.name && p.name.trim()),
  };
}

function applyConfigToUi(cfg) {
  $('enabled').checked = Boolean(cfg.enabled);
  $('fromStation').value = cfg.fromStation || 'VGLJ';
  $('toStation').value = cfg.toStation || 'SBC';
  $('autoTatkalDate').checked = Boolean(cfg.autoTatkalDate);
  $('journeyDate').value = cfg.journeyDate || '';
  $('journeyDate').disabled = Boolean(cfg.autoTatkalDate);
  $('quota').value = cfg.quota || 'TATKAL';
  $('travelClasses').value = cfg.travelClasses || '3A,2A';
  $('trainNumbers').value = cfg.trainNumbers || '';
  $('tatkalTriggerTime').value = cfg.tatkalTriggerTime || '10:00:00';
  $('waitForTatkalOpen').checked = Boolean(cfg.waitForTatkalOpen);
  $('considerAutoUpgrade').checked = Boolean(cfg.considerAutoUpgrade);
  $('bookOnlyConfirmBerths').checked = Boolean(cfg.bookOnlyConfirmBerths);
  $('allowRac').checked = Boolean(cfg.allowRac);
  $('allowWaitlist').checked = Boolean(cfg.allowWaitlist);
  $('autoClickContinue').checked = Boolean(cfg.autoClickContinue);
  $('reservationChoice').value = cfg.reservationChoice || '';
  $('paymentMode').value = cfg.paymentMode || 'UPI';
  $('travelInsurance').value = cfg.travelInsurance || 'yes';
  $('username').value = cfg.username || '';
  $('password').value = cfg.password || '';

  currentPassengers =
    Array.isArray(cfg.passengers) && cfg.passengers.length > 0
      ? structuredClone(cfg.passengers)
      : structuredClone(DEFAULT_CONFIG.passengers);
  renderPassengers();
}

function showStatus(msg) {
  $('statusMsg').textContent = msg;
  setTimeout(() => {
    if ($('statusMsg').textContent === msg) $('statusMsg').textContent = '';
  }, 2500);
}

let saveTimer = null;
function autoSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const next = collectConfig();
    await chrome.storage.local.set({ irctcConfig: next });
    showStatus('Auto-saved');
  }, 150);
}

async function init() {
  const stored = await chrome.storage.local.get('irctcConfig');
  const cfg = { ...DEFAULT_CONFIG, ...(stored.irctcConfig || {}) };
  applyConfigToUi(cfg);

  // Persist initial defaults if storage was empty
  if (!stored.irctcConfig) {
    await chrome.storage.local.set({ irctcConfig: cfg });
  }

  // Auto-save every single field change immediately so settings persist across popups & all tabs
  for (const el of document.querySelectorAll('main input, main select, header input')) {
    el.addEventListener('input', autoSave);
    el.addEventListener('change', autoSave);
  }

  $('autoTatkalDate').addEventListener('change', () => {
    $('journeyDate').disabled = $('autoTatkalDate').checked;
    autoSave();
  });

  $('addPaxBtn').addEventListener('click', () => {
    if (currentPassengers.length >= 4) {
      showStatus('Max 4 passengers allowed in Tatkal.');
      return;
    }
    currentPassengers.push({ name: '', fromMasterList: true, age: '', gender: 'M', berth: '' });
    renderPassengers();
    autoSave();
  });

  $('saveBtn').addEventListener('click', async () => {
    const next = collectConfig();
    await chrome.storage.local.set({ irctcConfig: next });
    showStatus('Saved! Reload or switch to IRCTC tab.');
  });

  $('openIrctcBtn').addEventListener('click', async () => {
    const next = collectConfig();
    next.enabled = true;
    $('enabled').checked = true;
    await chrome.storage.local.set({ irctcConfig: next });
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (activeTab?.id && (activeTab.url || '').includes('irctc.co.in')) {
      await chrome.tabs.update(activeTab.id, { url: 'https://www.irctc.co.in/nget/train-search' });
    } else {
      await chrome.tabs.create({ url: 'https://www.irctc.co.in/nget/train-search' });
    }
  });
}

init();
