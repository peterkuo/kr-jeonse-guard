'use strict';

const el = id => document.getElementById(id);
const LANG_STORAGE_KEY = 'kr-jeonse-guard.language';
const STATE_STORAGE_KEY = 'kr-jeonse-guard.state.v1';
const CHK_IDS = ['chk1', 'chk2', 'chk3', 'chk4', 'chk5', 'chk6', 'chk7'];

// Housing Lease Protection Act Enforcement Decree (effective 2023-02-21, current through 2026)
// Amounts in 만원 (10,000 KRW).
const PRIORITY_TIERS = {
  seoul: { depositCap: 16500, maxRepayment: 5500, labelKey: 'regionSeoul' },
  metro_overcrowded: { depositCap: 14500, maxRepayment: 4800, labelKey: 'regionOvercrowded' },
  metro_city: { depositCap: 8500, maxRepayment: 2800, labelKey: 'regionMetro' },
  other: { depositCap: 7500, maxRepayment: 2500, labelKey: 'regionOther' }
};

const PRESETS = {
  safe: {
    region: 'seoul',
    basis: 'market',
    propertyValue: 50000,
    seniorMortgage: 5000,
    depositAmount: 26000,
    monthlyRent: 0,
    conversionRate: 5.0
  },
  risky: {
    region: 'metro_overcrowded',
    basis: 'official',
    propertyValue: 18000,
    seniorMortgage: 6000,
    depositAmount: 19500,
    monthlyRent: 0,
    conversionRate: 5.0
  },
  banjeonse: {
    region: 'seoul',
    basis: 'market',
    propertyValue: 35000,
    seniorMortgage: 8000,
    depositAmount: 12000,
    monthlyRent: 65,
    conversionRate: 5.0
  }
};

const DEFAULT_STATE = {
  schemaVersion: 1,
  region: 'seoul',
  basis: 'market',
  propertyValue: 32000,
  seniorMortgage: 4000,
  depositAmount: 18000,
  monthlyRent: 0,
  conversionRate: 5.0,
  checklist: { chk1: false, chk2: false, chk3: false, chk4: false, chk5: false, chk6: false, chk7: false }
};

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
let toastTimer = 0;
let undoSnapshot = null;

function currentLang() {
  return messages[document.documentElement.lang] ? document.documentElement.lang : 'en';
}

function showToast(message, options = {}) {
  if (!toast) return;
  clearTimeout(toastTimer);
  const durationMs = options.durationMs ?? 1800;
  toast.replaceChildren();
  const msgSpan = document.createElement('span');
  msgSpan.textContent = String(message ?? '');
  toast.append(msgSpan);
  if (typeof options.onUndo === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-undo-btn';
    btn.textContent = messages[currentLang()].undo;
    btn.onclick = () => {
      options.onUndo();
      hideToast();
    };
    toast.append(btn);
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

function hideToast() {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(LANG_STORAGE_KEY)); } catch {}
el('version').textContent = RELEASE + ' · Beta';
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function cloneState(src) {
  return {
    schemaVersion: 1,
    region: Object.hasOwn(PRIORITY_TIERS, src.region) ? src.region : DEFAULT_STATE.region,
    basis: src.basis === 'official' ? 'official' : 'market',
    propertyValue: clampNum(src.propertyValue, 0, 10000000, DEFAULT_STATE.propertyValue),
    seniorMortgage: clampNum(src.seniorMortgage, 0, 10000000, DEFAULT_STATE.seniorMortgage),
    depositAmount: clampNum(src.depositAmount, 0, 10000000, DEFAULT_STATE.depositAmount),
    monthlyRent: clampNum(src.monthlyRent, 0, 100000, DEFAULT_STATE.monthlyRent),
    conversionRate: clampNum(src.conversionRate, 0.5, 20, DEFAULT_STATE.conversionRate),
    checklist: Object.fromEntries(CHK_IDS.map(id => [id, Boolean(src.checklist?.[id])]))
  };
}

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function loadState() {
  let state = cloneState(DEFAULT_STATE);
  try {
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state = cloneState(parsed);
      }
    }
  } catch {}
  // Hash parameters override initial scenario for link sharing (hash is never sent to servers)
  if (location.hash && location.hash.length > 1) {
    const hp = new URLSearchParams(location.hash.slice(1));
    if (hp.has('region') && Object.hasOwn(PRIORITY_TIERS, hp.get('region'))) state.region = hp.get('region');
    if (hp.has('basis')) state.basis = hp.get('basis') === 'official' ? 'official' : 'market';
    if (hp.has('val')) state.propertyValue = clampNum(hp.get('val'), 0, 10000000, state.propertyValue);
    if (hp.has('mort')) state.seniorMortgage = clampNum(hp.get('mort'), 0, 10000000, state.seniorMortgage);
    if (hp.has('dep')) state.depositAmount = clampNum(hp.get('dep'), 0, 10000000, state.depositAmount);
    if (hp.has('rent')) state.monthlyRent = clampNum(hp.get('rent'), 0, 100000, state.monthlyRent);
    if (hp.has('rate')) state.conversionRate = clampNum(hp.get('rate'), 0.5, 20, state.conversionRate);
  }
  return state;
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

function hasUnsavedChanges() {
  return false;
}

function formatManwon(amount, lang) {
  const n = Math.round(Number(amount) || 0);
  const eok = Math.floor(n / 10000);
  const rem = n % 10000;
  if (lang === 'ko') {
    if (eok > 0 && rem > 0) return `${eok.toLocaleString('ko-KR')}억 ${rem.toLocaleString('ko-KR')}만원`;
    if (eok > 0) return `${eok.toLocaleString('ko-KR')}억 원`;
    return `${n.toLocaleString('ko-KR')}만원`;
  }
  const million = n / 100;
  return `${n.toLocaleString('en-US')} 만원 (${million.toLocaleString('en-US', { maximumFractionDigits: 1 })}M KRW)`;
}

function computeAudit(s) {
  const prop = Math.max(0, Number(s.propertyValue) || 0);
  const mort = Math.max(0, Number(s.seniorMortgage) || 0);
  const dep = Math.max(0, Number(s.depositAmount) || 0);
  const rent = Math.max(0, Number(s.monthlyRent) || 0);
  const rate = clampNum(s.conversionRate, 0.5, 20, 5.0);

  const recognizedValue = s.basis === 'official' ? prop * 1.4 : prop;
  const hugCeiling = s.basis === 'official' ? prop * 1.26 : prop * 0.9;
  const totalClaim = mort + dep;
  const totalRatio = recognizedValue > 0 ? (totalClaim / recognizedValue) * 100 : 0;
  const pureRatio = recognizedValue > 0 ? (dep / recognizedValue) * 100 : 0;
  const hugPass = prop > 0 && dep > 0 ? totalClaim <= hugCeiling : null;

  const auction75Total = recognizedValue * 0.75;
  const auction75Recoverable = Math.max(0, Math.min(dep, auction75Total - mort));

  const convertedJeonse = rent > 0 ? dep + (rent * 12) / (rate / 100) : dep;

  const tier = PRIORITY_TIERS[s.region] || PRIORITY_TIERS.seoul;
  const halfCap = recognizedValue * 0.5;
  const eligible = dep > 0 && dep <= tier.depositCap;
  const maxProtected = eligible ? Math.min(tier.maxRepayment, dep, halfCap) : 0;

  let level = 'empty';
  if (prop > 0 && dep > 0) {
    if (totalRatio > 100) level = 'critical';
    else if (totalRatio > 90 || hugPass === false || totalRatio > 80) level = 'high';
    else if (totalRatio > 70) level = 'caution';
    else level = 'safe';
  }

  return {
    prop, mort, dep, rent, rate,
    recognizedValue, hugCeiling, totalClaim,
    totalRatio, pureRatio, hugPass,
    auction75Recoverable, convertedJeonse,
    tier, halfCap, eligible, maxProtected, level
  };
}

function syncInputsFromState() {
  el('regionSelect').value = state.region;
  el('basisMarket').setAttribute('aria-pressed', String(state.basis === 'market'));
  el('basisOfficial').setAttribute('aria-pressed', String(state.basis === 'official'));
  el('propertyValue').value = String(state.propertyValue);
  el('seniorMortgage').value = String(state.seniorMortgage);
  el('depositAmount').value = String(state.depositAmount);
  el('monthlyRent').value = String(state.monthlyRent);
  el('conversionRate').value = String(state.conversionRate);
  for (const id of CHK_IDS) {
    el(id).checked = Boolean(state.checklist[id]);
  }
}

function renderAudit() {
  const lang = currentLang();
  const t = messages[lang];
  const r = computeAudit(state);

  el('propertyValueFormatted').textContent = formatManwon(r.prop, lang);
  el('seniorMortgageFormatted').textContent = formatManwon(r.mort, lang);
  el('depositAmountFormatted').textContent = formatManwon(r.dep, lang);
  el('monthlyRentFormatted').textContent = r.rent > 0 ? formatManwon(r.rent, lang) : '0';

  const card = el('verdictCard');
  card.dataset.level = r.level;

  const badgeMap = {
    empty: ['verdictEmpty', 'verdictEmptyDesc'],
    safe: ['verdictSafe', 'verdictSafeDesc'],
    caution: ['verdictCaution', 'verdictCautionDesc'],
    high: ['verdictHigh', 'verdictHighDesc'],
    critical: ['verdictCritical', 'verdictCriticalDesc']
  };
  const [bKey, dKey] = badgeMap[r.level];
  el('verdictBadge').textContent = t[bKey];
  el('verdictDesc').textContent = t[dKey];

  const glyph = el('verdictGlyph');
  if (r.level === 'safe') glyph.setAttribute('d', 'm9 12 2 2 4-4');
  else if (r.level === 'caution') glyph.setAttribute('d', 'M12 8v5m0 3h.01');
  else glyph.setAttribute('d', 'm9.5 9.5 5 5m0-5-5 5');

  el('totalRatioHero').textContent = r.prop > 0 && r.dep > 0 ? r.totalRatio.toFixed(1) + '%' : '—';
  const fillPct = r.prop > 0 && r.dep > 0 ? Math.min(100, (r.totalRatio / 120) * 100) : 0;
  el('meterFill').style.width = fillPct.toFixed(1) + '%';

  el('metricTotalRatioVal').textContent = r.prop > 0 ? r.totalRatio.toFixed(1) + '%' : '—';
  el('metricPureRatioVal').textContent = r.prop > 0 ? r.pureRatio.toFixed(1) + '%' : '—';
  el('metricRecognizedVal').textContent = r.prop > 0 ? formatManwon(r.recognizedValue, lang) : '—';
  el('metricHugLimitVal').textContent = r.prop > 0 ? formatManwon(r.hugCeiling, lang) : '—';

  const hugTag = el('hugStatusTag');
  if (r.hugPass === null) {
    hugTag.textContent = '—';
    hugTag.removeAttribute('data-ok');
  } else {
    hugTag.textContent = r.hugPass ? t.hugPass : t.hugFail;
    hugTag.dataset.ok = String(r.hugPass);
  }

  el('metricAuction75Val').textContent = r.prop > 0 && r.dep > 0 ? formatManwon(r.auction75Recoverable, lang) : '—';
  el('metricConvertedVal').textContent = r.rent > 0 ? formatManwon(r.convertedJeonse, lang) : '—';

  const pBadge = el('priorityBadge');
  if (r.dep <= 0) {
    pBadge.textContent = '—';
    pBadge.removeAttribute('data-eligible');
  } else {
    pBadge.textContent = r.eligible ? t.priorityEligible : t.priorityIneligible;
    pBadge.dataset.eligible = String(r.eligible);
  }

  el('priorityProtectedVal').textContent = r.dep > 0 ? formatManwon(r.maxProtected, lang) : '—';
  el('priorityRegionCapVal').textContent = formatManwon(r.tier.depositCap, lang);
  el('priorityHalfCapVal').textContent = r.prop > 0 ? formatManwon(r.halfCap, lang) : '—';

  const doneCount = CHK_IDS.filter(id => state.checklist[id]).length;
  el('checklistProgress').textContent = t.checklistProgress
    .replace('{done}', String(doneCount))
    .replace('{total}', String(CHK_IDS.length));
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key]) node.textContent = t[key];
  }
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'kr-jeonse-guard', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderAudit();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(LANG_STORAGE_KEY, choice);
    else localStorage.removeItem(LANG_STORAGE_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

function bindNumericInput(id, key, min, max, fallback) {
  const input = el(id);
  const handler = () => {
    const val = input.value === '' ? 0 : Number(input.value);
    state[key] = clampNum(val, min, max, fallback);
    saveState();
    renderAudit();
  };
  input.addEventListener('input', handler);
  input.addEventListener('change', () => {
    input.value = String(state[key]);
  });
}

el('regionSelect').addEventListener('change', () => {
  const v = el('regionSelect').value;
  if (Object.hasOwn(PRIORITY_TIERS, v)) {
    state.region = v;
    saveState();
    renderAudit();
  }
});

el('basisMarket').onclick = () => {
  state.basis = 'market';
  syncInputsFromState();
  saveState();
  renderAudit();
};

el('basisOfficial').onclick = () => {
  state.basis = 'official';
  syncInputsFromState();
  saveState();
  renderAudit();
};

bindNumericInput('propertyValue', 'propertyValue', 0, 10000000, 0);
bindNumericInput('seniorMortgage', 'seniorMortgage', 0, 10000000, 0);
bindNumericInput('depositAmount', 'depositAmount', 0, 10000000, 0);
bindNumericInput('monthlyRent', 'monthlyRent', 0, 100000, 0);
bindNumericInput('conversionRate', 'conversionRate', 0.5, 20, 5.0);

for (const id of CHK_IDS) {
  el(id).addEventListener('change', () => {
    state.checklist[id] = el(id).checked;
    saveState();
    renderAudit();
  });
}

function applyPreset(key) {
  const p = PRESETS[key];
  if (!p) return;
  state = { ...state, ...p, checklist: { ...state.checklist } };
  syncInputsFromState();
  saveState();
  renderAudit();
}

el('presetSafe').onclick = () => applyPreset('safe');
el('presetRisky').onclick = () => applyPreset('risky');
el('presetBanjeonse').onclick = () => applyPreset('banjeonse');

el('resetBtn').onclick = () => {
  undoSnapshot = cloneState(state);
  state = cloneState({
    ...DEFAULT_STATE,
    propertyValue: 0,
    seniorMortgage: 0,
    depositAmount: 0,
    monthlyRent: 0
  });
  syncInputsFromState();
  saveState();
  renderAudit();
  showToast(messages[currentLang()].resetDone, {
    durationMs: 4200,
    onUndo: () => {
      if (!undoSnapshot) return;
      state = cloneState(undoSnapshot);
      undoSnapshot = null;
      syncInputsFromState();
      saveState();
      renderAudit();
    }
  });
};

async function copyTextSafe(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

function buildSummaryText() {
  const lang = currentLang();
  const t = messages[lang];
  const r = computeAudit(state);
  const doneCount = CHK_IDS.filter(id => state.checklist[id]).length;
  const lines = [
    `[${t.appTitle}] (${RELEASE})`,
    `${t.regionLabel}: ${t[r.tier.labelKey]}`,
    `${t.propertyValueLabel}: ${formatManwon(r.prop, lang)} (${state.basis === 'official' ? t.basisOfficial : t.basisMarket})`,
    `${t.seniorMortgageLabel}: ${formatManwon(r.mort, lang)}`,
    `${t.depositLabel}: ${formatManwon(r.dep, lang)}` + (r.rent > 0 ? ` / ${t.monthlyRentLabel}: ${formatManwon(r.rent, lang)}` : ''),
    `${t.verdictTitle}: ${el('verdictBadge').textContent} (${el('totalRatioHero').textContent})`,
    `${t.metricHugLimit}: ${formatManwon(r.hugCeiling, lang)} — ${el('hugStatusTag').textContent}`,
    `${t.priorityTitle}: ${el('priorityBadge').textContent} (${formatManwon(r.maxProtected, lang)})`,
    `${t.checklistTitle}: ${doneCount}/${CHK_IDS.length}`
  ];
  return lines.join('\n');
}

el('copySummary').onclick = async () => {
  const t = messages[currentLang()];
  const ok = await copyTextSafe(buildSummaryText());
  showToast(ok ? t.copiedToast : t.copyFailedToast);
};

el('shareLink').onclick = async () => {
  const t = messages[currentLang()];
  const base = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/kr-jeonse-guard/'
    : location.origin + location.pathname;
  const hp = new URLSearchParams({
    region: state.region,
    basis: state.basis,
    val: String(state.propertyValue),
    mort: String(state.seniorMortgage),
    dep: String(state.depositAmount),
    rent: String(state.monthlyRent),
    rate: String(state.conversionRate)
  });
  const shareUrl = `${base}?lang=${currentLang()}#${hp.toString()}`;
  if (typeof navigator.share === 'function' && location.protocol !== 'file:') {
    try {
      await navigator.share({ title: t.appTitle, url: shareUrl });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  const ok = await copyTextSafe(shareUrl);
  showToast(ok ? t.sharedToast : t.copyFailedToast);
};

window.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !dialog.open) {
      dialog.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Please reset or reload.', { durationMs: 3500 });
});

syncInputsFromState();
translate();
