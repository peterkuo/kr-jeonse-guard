'use strict';

const el = id => document.getElementById(id);
const LANG_STORAGE_KEY = 'kr-jeonse-guard.language';
const STATE_STORAGE_KEY = 'kr-jeonse-guard.state.v1';
const CHK_IDS = ['chk1', 'chk2', 'chk3', 'chk4', 'chk5', 'chk6', 'chk7'];
const DEFAULT_EVAL_DATE = '2026-06-01';

const CK = typeof CalculatorKit !== 'undefined' ? CalculatorKit : null;
const DESC = typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null;
if (!CK || !DESC) {
  throw new Error('kr-jeonse-guard: calc-kit.js and calc-descriptor.js must load before app.js');
}

const calcEngine = CK.createCalculatorEngine(DESC);
const _descLaw = DESC.LAW_META;

// Canonical statutory metadata sourced directly from compiled CalculatorDescriptor (R130/R196).
const LAW_META = Object.freeze({
  region: _descLaw.region,
  taxYear: _descLaw.taxYear,
  effectiveFrom: _descLaw.effectiveFrom,
  effectiveTo: _descLaw.effectiveTo,
  reviewDue: _descLaw.reviewDue,
  authority: _descLaw.authority,
  officialUrl: _descLaw.officialUrl,
  timeZone: _descLaw.timeZone
});

const PRIORITY_TIERS_KRW = DESC.params['kr2026'].priorityTiers;
const PRIORITY_LABEL_KEYS = {
  seoul: 'regionSeoul',
  metro_overcrowded: 'regionOvercrowded',
  metro_city: 'regionMetro',
  other: 'regionOther'
};

const PRIORITY_TIERS = Object.fromEntries(
  Object.entries(PRIORITY_TIERS_KRW).map(([k, v]) => [
    k,
    {
      depositCap: Number(BigInt(v.depositCapKrw) / 10000n),
      maxRepayment: Number(BigInt(v.maxRepaymentKrw) / 10000n),
      labelKey: PRIORITY_LABEL_KEYS[k] || 'regionOther'
    }
  ])
);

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

const FIELD_INPUT_IDS = {
  propertyValueKrw: { inputId: 'propertyValue', errorId: 'propertyValueError', maxLabel: '10,000,000 만원' },
  seniorMortgageKrw: { inputId: 'seniorMortgage', errorId: 'seniorMortgageError', maxLabel: '10,000,000 만원' },
  jeonseDepositKrw: { inputId: 'depositAmount', errorId: 'depositAmountError', maxLabel: '10,000,000 만원' },
  monthlyRentKrw: { inputId: 'monthlyRent', errorId: 'monthlyRentError', maxLabel: '100,000 만원' },
  conversionRatePct: { inputId: 'conversionRate', errorId: 'conversionRateError', isRate: true }
};

const NUMERIC_BINDINGS = [
  ['propertyValue', 'propertyValue', 'propertyValueKrw', '0', '100000000000'],
  ['seniorMortgage', 'seniorMortgage', 'seniorMortgageKrw', '0', '100000000000'],
  ['depositAmount', 'depositAmount', 'jeonseDepositKrw', '0', '100000000000'],
  ['monthlyRent', 'monthlyRent', 'monthlyRentKrw', '0', '1000000000'],
  ['conversionRate', 'conversionRate', 'conversionRatePct', '0.5', '20']
];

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

function clampFinite(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function normalizeNumericRaw(raw) {
  if (raw === undefined || raw === null) return '';
  return String(raw).trim().replace(/[０-９]/g, c => String(c.charCodeAt(0) - 65296));
}

// Pure string decimal scaling (1 만원 = 10,000 KRW) — avoids IEEE-754 float drift completely.
// Malformed, negative, empty, or over-precision inputs are returned untouched so engine rejects them.
function manwonRawToKrw(raw) {
  const s = normalizeNumericRaw(raw);
  if (!s) return '';
  if (/[eE+\-−－]/.test(s)) return s;
  const parts = s.split('.');
  if (parts.length > 2) return s;
  let whole = parts[0];
  const frac = parts[1] ?? '';
  if (!whole) return s;
  if (whole.includes(',')) {
    const chunks = whole.split(',');
    if (!/^[1-9]\d{0,2}$/.test(chunks[0]) || !chunks.slice(1).every(c => /^\d{3}$/.test(c))) {
      return s;
    }
    whole = chunks.join('');
  } else if (!/^\d+$/.test(whole)) {
    return s;
  }
  if (frac && (!/^\d+$/.test(frac) || frac.length > 4)) {
    return s;
  }
  const scaled = (whole + frac.padEnd(4, '0')).replace(/^0+(?=\d)/, '');
  return scaled || '0';
}

function krwBigIntToManwonNumber(val) {
  if (typeof val !== 'bigint') return null;
  const num = Number(val) / 10000;
  return Number.isFinite(num) ? num : null;
}

function cloneState(src) {
  return {
    schemaVersion: 1,
    region: Object.hasOwn(PRIORITY_TIERS, src.region) ? src.region : DEFAULT_STATE.region,
    basis: src.basis === 'official' ? 'official' : 'market',
    propertyValue: clampFinite(src.propertyValue, 0, 10000000, DEFAULT_STATE.propertyValue),
    seniorMortgage: clampFinite(src.seniorMortgage, 0, 10000000, DEFAULT_STATE.seniorMortgage),
    depositAmount: clampFinite(src.depositAmount, 0, 10000000, DEFAULT_STATE.depositAmount),
    monthlyRent: clampFinite(src.monthlyRent, 0, 100000, DEFAULT_STATE.monthlyRent),
    conversionRate: clampFinite(src.conversionRate, 0.5, 20, DEFAULT_STATE.conversionRate),
    checklist: Object.fromEntries(CHK_IDS.map(id => [id, Boolean(src.checklist?.[id])]))
  };
}

function draftsFromState(s) {
  return {
    propertyValue: String(s.propertyValue),
    seniorMortgage: String(s.seniorMortgage),
    depositAmount: String(s.depositAmount),
    monthlyRent: String(s.monthlyRent),
    conversionRate: String(s.conversionRate)
  };
}

function loadState() {
  let loaded = cloneState(DEFAULT_STATE);
  try {
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        loaded = cloneState(parsed);
      }
    }
  } catch {}
  const loadedDrafts = draftsFromState(loaded);
  if (location.hash && location.hash.length > 1) {
    const hp = new URLSearchParams(location.hash.slice(1));
    if (hp.has('region') && Object.hasOwn(PRIORITY_TIERS, hp.get('region'))) loaded.region = hp.get('region');
    if (hp.has('basis')) loaded.basis = hp.get('basis') === 'official' ? 'official' : 'market';
    const hashFieldMap = [
      ['val', 'propertyValue'],
      ['mort', 'seniorMortgage'],
      ['dep', 'depositAmount'],
      ['rent', 'monthlyRent'],
      ['rate', 'conversionRate']
    ];
    for (const [param, key] of hashFieldMap) {
      if (hp.has(param)) {
        const rawVal = hp.get(param);
        loadedDrafts[key] = rawVal;
      }
    }
    const candidateCheck = computeAuditFromDrafts(loaded.region, loaded.basis, loadedDrafts);
    if (candidateCheck.ok) {
      loaded.propertyValue = candidateCheck.prop;
      loaded.seniorMortgage = candidateCheck.mort;
      loaded.depositAmount = candidateCheck.dep;
      loaded.monthlyRent = candidateCheck.rent;
      loaded.conversionRate = candidateCheck.rate;
    }
  }
  return { state: loaded, drafts: loadedDrafts };
}

const initialLoad = loadState();
let state = initialLoad.state;
let drafts = initialLoad.drafts;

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

function computeAuditFromKrw(input, options = {}) {
  const evalDate = options.evaluationDate ?? DEFAULT_EVAL_DATE;
  const now = options.now instanceof Date ? options.now : new Date();
  return calcEngine.evaluate(input, { evaluationDate: evalDate, now });
}

function buildEngineInput(region, basis, rawDrafts) {
  return {
    region: String(region),
    basis: String(basis),
    propertyValueKrw: manwonRawToKrw(rawDrafts.propertyValue),
    seniorMortgageKrw: manwonRawToKrw(rawDrafts.seniorMortgage),
    jeonseDepositKrw: manwonRawToKrw(rawDrafts.depositAmount),
    monthlyRentKrw: manwonRawToKrw(rawDrafts.monthlyRent),
    conversionRatePct: normalizeNumericRaw(rawDrafts.conversionRate)
  };
}

function computeAuditFromDrafts(region, basis, rawDrafts) {
  const input = buildEngineInput(region, basis, rawDrafts);
  const res = computeAuditFromKrw(input);
  const reviewNotice = CK.checkLawReviewDue(LAW_META, new Date());
  const tier = PRIORITY_TIERS[region] || PRIORITY_TIERS.seoul;

  if (!res.actionsAllowed) {
    return {
      ok: false,
      errorField: res.errorField,
      reason: res.reason,
      reviewNotice,
      prop: null,
      mort: null,
      dep: null,
      rent: null,
      rate: null,
      recognizedValue: null,
      hugCeiling: null,
      totalClaim: null,
      totalRatio: null,
      pureRatio: null,
      hugPass: null,
      hugEligible: null,
      excessKrw: null,
      auction75Recoverable: null,
      auction75Unrecovered: null,
      convertedJeonse: null,
      tier,
      halfCap: null,
      eligible: false,
      maxProtected: 0,
      level: 'empty'
    };
  }

  const out = res.snapshot.outputs;
  const propKrw = BigInt(input.propertyValueKrw);
  const mortKrw = BigInt(input.seniorMortgageKrw);
  const depKrw = BigInt(input.jeonseDepositKrw);
  const rentKrw = BigInt(input.monthlyRentKrw);
  const rateNum = Number(input.conversionRatePct);

  const hasCoreInputs = Boolean(out.hasCoreInputs);
  const hasPropertyValue = Boolean(out.hasPropertyValue);
  const totalRatioBps = typeof out.totalRatioBps === 'bigint' ? out.totalRatioBps : null;
  const pureRatioBps = typeof out.pureRatioBps === 'bigint' ? out.pureRatioBps : null;

  return {
    ok: true,
    errorField: null,
    reason: null,
    ruleSetId: res.snapshot.ruleSetId,
    reviewNotice,
    prop: krwBigIntToManwonNumber(propKrw),
    mort: krwBigIntToManwonNumber(mortKrw),
    dep: krwBigIntToManwonNumber(depKrw),
    rent: krwBigIntToManwonNumber(rentKrw),
    rate: rateNum,
    recognizedValueKrw: out.recognizedValueKrw,
    maxTotalDebtAndDepositKrw: out.maxTotalDebtAndDepositKrw,
    totalExposureKrw: out.totalExposureKrw,
    excessKrw: out.excessKrw,
    hugEligible: Boolean(out.eligible),
    auction75RecoverableKrw: out.auction75RecoverableKrw,
    auction75UnrecoveredKrw: out.auction75UnrecoveredKrw,
    convertedJeonseKrw: out.convertedJeonseKrw,
    priorityProtectedKrw: out.priorityProtectedKrw,
    totalRatioBps,
    pureRatioBps,
    recognizedValue: krwBigIntToManwonNumber(out.recognizedValueKrw),
    hugCeiling: krwBigIntToManwonNumber(out.maxTotalDebtAndDepositKrw),
    totalClaim: krwBigIntToManwonNumber(out.totalExposureKrw),
    totalRatio: totalRatioBps !== null ? Number(totalRatioBps) / 100 : 0,
    pureRatio: pureRatioBps !== null ? Number(pureRatioBps) / 100 : 0,
    hugPass: hasCoreInputs ? Boolean(out.eligible) : null,
    auction75Recoverable: krwBigIntToManwonNumber(out.auction75RecoverableKrw),
    auction75Unrecovered: krwBigIntToManwonNumber(out.auction75UnrecoveredKrw),
    convertedJeonse: krwBigIntToManwonNumber(out.convertedJeonseKrw),
    tier,
    halfCap: krwBigIntToManwonNumber(out.priorityHalfCapKrw),
    eligible: Boolean(out.priorityEligible),
    maxProtected: krwBigIntToManwonNumber(out.priorityProtectedKrw),
    hasPropertyValue,
    hasCoreInputs,
    level: String(out.riskLevel || 'empty')
  };
}

// Legacy-compatible computeAudit(s) entry point backed by the single calculator-kit engine.
function computeAudit(s) {
  return computeAuditFromDrafts(
    s.region,
    s.basis,
    {
      propertyValue: String(s.propertyValue),
      seniorMortgage: String(s.seniorMortgage),
      depositAmount: String(s.depositAmount),
      monthlyRent: String(s.monthlyRent),
      conversionRate: String(s.conversionRate)
    }
  );
}

function syncInputsFromState() {
  el('regionSelect').value = state.region;
  el('basisMarket').setAttribute('aria-pressed', String(state.basis === 'market'));
  el('basisOfficial').setAttribute('aria-pressed', String(state.basis === 'official'));
  el('propertyValue').value = drafts.propertyValue;
  el('seniorMortgage').value = drafts.seniorMortgage;
  el('depositAmount').value = drafts.depositAmount;
  el('monthlyRent').value = drafts.monthlyRent;
  el('conversionRate').value = drafts.conversionRate;
  for (const id of CHK_IDS) {
    el(id).checked = Boolean(state.checklist[id]);
  }
}

function updateFieldValidationUI(audit, t) {
  for (const [engineField, meta] of Object.entries(FIELD_INPUT_IDS)) {
    const inputNode = el(meta.inputId);
    const errNode = el(meta.errorId);
    const isErr = !audit.ok && audit.errorField === engineField;
    inputNode.setAttribute('aria-invalid', String(isErr));
    if (errNode) {
      if (isErr) {
        errNode.textContent = meta.isRate
          ? t.errInvalidRate
          : t.errInvalidAmount.replace('{max}', meta.maxLabel);
        errNode.hidden = false;
      } else {
        errNode.textContent = '';
        errNode.hidden = true;
      }
    }
  }
}

function renderAudit() {
  const lang = currentLang();
  const t = messages[lang];
  const r = computeAuditFromDrafts(state.region, state.basis, drafts);

  const reviewBanner = el('reviewDueBanner');
  if (reviewBanner) {
    const notice = CK.checkLawReviewDue(LAW_META, new Date());
    reviewBanner.hidden = !notice.due;
  }

  updateFieldValidationUI(r, t);

  const copyBtn = el('copySummary');
  const shareBtn = el('shareLink');
  if (copyBtn) copyBtn.disabled = !r.ok;
  if (shareBtn) shareBtn.disabled = !r.ok;

  const previewMap = [
    ['propertyValueFormatted', drafts.propertyValue, false],
    ['seniorMortgageFormatted', drafts.seniorMortgage, false],
    ['depositAmountFormatted', drafts.depositAmount, false],
    ['monthlyRentFormatted', drafts.monthlyRent, true]
  ];
  for (const [targetId, raw, hideZero] of previewMap) {
    const krw = manwonRawToKrw(raw);
    const isDigits = /^\d+$/.test(krw);
    if (!isDigits) {
      el(targetId).textContent = '—';
    } else {
      const mVal = Number(BigInt(krw)) / 10000;
      el(targetId).textContent = hideZero && mVal <= 0 ? '0' : formatManwon(mVal, lang);
    }
  }

  const card = el('verdictCard');
  if (!r.ok) {
    card.dataset.level = 'empty';
    el('verdictBadge').textContent = t.verdictEmpty;
    el('verdictDesc').textContent = t.validationBlocked;
    el('verdictGlyph').setAttribute('d', 'M12 8v5m0 3h.01');
    el('totalRatioHero').textContent = '—';
    el('meterFill').style.width = '0%';
    el('metricTotalRatioVal').textContent = '—';
    el('metricPureRatioVal').textContent = '—';
    el('metricRecognizedVal').textContent = '—';
    el('metricHugLimitVal').textContent = '—';
    el('hugStatusTag').textContent = '—';
    el('hugStatusTag').removeAttribute('data-ok');
    el('metricAuction75Val').textContent = '—';
    if (el('auctionShortfallTag')) el('auctionShortfallTag').textContent = '';
    el('metricConvertedVal').textContent = '—';
    el('priorityBadge').textContent = '—';
    el('priorityBadge').removeAttribute('data-eligible');
    el('priorityProtectedVal').textContent = '—';
    el('priorityRegionCapVal').textContent = formatManwon(r.tier.depositCap, lang);
    el('priorityHalfCapVal').textContent = '—';
    const doneCount = CHK_IDS.filter(id => state.checklist[id]).length;
    el('checklistProgress').textContent = t.checklistProgress
      .replace('{done}', String(doneCount))
      .replace('{total}', String(CHK_IDS.length));
    return;
  }

  card.dataset.level = r.level;

  const badgeMap = {
    empty: ['verdictEmpty', 'verdictEmptyDesc'],
    safe: ['verdictSafe', 'verdictSafeDesc'],
    caution: ['verdictCaution', 'verdictCautionDesc'],
    high: ['verdictHigh', 'verdictHighDesc'],
    critical: ['verdictCritical', 'verdictCriticalDesc']
  };
  const [bKey, dKey] = badgeMap[r.level] || badgeMap.empty;
  el('verdictBadge').textContent = t[bKey];
  el('verdictDesc').textContent = t[dKey];

  const glyph = el('verdictGlyph');
  if (r.level === 'safe') glyph.setAttribute('d', 'm9 12 2 2 4-4');
  else if (r.level === 'caution') glyph.setAttribute('d', 'M12 8v5m0 3h.01');
  else glyph.setAttribute('d', 'm9.5 9.5 5 5m0-5-5 5');

  el('totalRatioHero').textContent = r.hasCoreInputs && r.totalRatioBps !== null ? r.totalRatio.toFixed(1) + '%' : '—';
  const fillPct = r.hasCoreInputs && r.totalRatioBps !== null ? Math.min(100, Math.max(0, r.totalRatio)) : 0;
  el('meterFill').style.width = fillPct.toFixed(1) + '%';

  el('metricTotalRatioVal').textContent = r.hasPropertyValue && r.totalRatioBps !== null ? r.totalRatio.toFixed(1) + '%' : '—';
  el('metricPureRatioVal').textContent = r.hasPropertyValue && r.pureRatioBps !== null ? r.pureRatio.toFixed(1) + '%' : '—';
  el('metricRecognizedVal').textContent = r.hasPropertyValue ? formatManwon(r.recognizedValue, lang) : '—';
  el('metricHugLimitVal').textContent = r.hasPropertyValue ? formatManwon(r.hugCeiling, lang) : '—';

  const hugTag = el('hugStatusTag');
  if (r.hugPass === null) {
    hugTag.textContent = '—';
    hugTag.removeAttribute('data-ok');
  } else if (r.hugPass) {
    hugTag.textContent = t.hugPass;
    hugTag.dataset.ok = 'true';
  } else {
    const excessManwon = krwBigIntToManwonNumber(r.excessKrw);
    hugTag.textContent = `${t.hugFail} · ${t.hugExcessLabel.replace('{amount}', formatManwon(excessManwon, lang))}`;
    hugTag.dataset.ok = 'false';
  }

  el('metricAuction75Val').textContent = r.hasCoreInputs ? formatManwon(r.auction75Recoverable, lang) : '—';
  const shortfallTag = el('auctionShortfallTag');
  if (shortfallTag) {
    shortfallTag.textContent = r.hasCoreInputs && r.auction75Unrecovered > 0
      ? t.auctionShortfallLabel.replace('{amount}', formatManwon(r.auction75Unrecovered, lang))
      : '';
  }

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
  el('priorityHalfCapVal').textContent = r.hasPropertyValue ? formatManwon(r.halfCap, lang) : '—';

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

function persistIfValid() {
  const audit = computeAuditFromDrafts(state.region, state.basis, drafts);
  if (audit.ok) {
    state.propertyValue = audit.prop;
    state.seniorMortgage = audit.mort;
    state.depositAmount = audit.dep;
    state.monthlyRent = audit.rent;
    state.conversionRate = audit.rate;
    saveState();
  }
}

for (const [inputId, stateKey] of NUMERIC_BINDINGS) {
  const input = el(inputId);
  const onUpdate = () => {
    drafts[stateKey] = input.value;
    persistIfValid();
    renderAudit();
  };
  input.addEventListener('input', onUpdate);
  input.addEventListener('change', onUpdate);
  input.addEventListener('blur', onUpdate);
}

el('regionSelect').addEventListener('change', () => {
  const v = el('regionSelect').value;
  if (Object.hasOwn(PRIORITY_TIERS, v)) {
    state.region = v;
    persistIfValid();
    renderAudit();
  }
});

el('basisMarket').onclick = () => {
  state.basis = 'market';
  el('basisMarket').setAttribute('aria-pressed', 'true');
  el('basisOfficial').setAttribute('aria-pressed', 'false');
  persistIfValid();
  renderAudit();
};

el('basisOfficial').onclick = () => {
  state.basis = 'official';
  el('basisMarket').setAttribute('aria-pressed', 'false');
  el('basisOfficial').setAttribute('aria-pressed', 'true');
  persistIfValid();
  renderAudit();
};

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
  drafts = draftsFromState(state);
  syncInputsFromState();
  saveState();
  renderAudit();
}

el('presetSafe').onclick = () => applyPreset('safe');
el('presetRisky').onclick = () => applyPreset('risky');
el('presetBanjeonse').onclick = () => applyPreset('banjeonse');

el('resetBtn').onclick = () => {
  undoSnapshot = { state: cloneState(state), drafts: { ...drafts } };
  state = cloneState({
    ...DEFAULT_STATE,
    propertyValue: 0,
    seniorMortgage: 0,
    depositAmount: 0,
    monthlyRent: 0
  });
  drafts = draftsFromState(state);
  syncInputsFromState();
  saveState();
  renderAudit();
  showToast(messages[currentLang()].resetDone, {
    durationMs: 4200,
    onUndo: () => {
      if (!undoSnapshot) return;
      state = cloneState(undoSnapshot.state);
      drafts = { ...undoSnapshot.drafts };
      undoSnapshot = null;
      syncInputsFromState();
      persistIfValid();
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
  const r = computeAuditFromDrafts(state.region, state.basis, drafts);
  if (!r.ok) return '';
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
  const summary = buildSummaryText();
  if (!summary) return;
  const ok = await copyTextSafe(summary);
  showToast(ok ? t.copiedToast : t.copyFailedToast);
};

el('shareLink').onclick = async () => {
  const t = messages[currentLang()];
  const r = computeAuditFromDrafts(state.region, state.basis, drafts);
  if (!r.ok) return;
  const base = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/kr-jeonse-guard/'
    : location.origin + location.pathname;
  const hp = new URLSearchParams({
    region: state.region,
    basis: state.basis,
    val: String(r.prop),
    mort: String(r.mort),
    dep: String(r.dep),
    rent: String(r.rent),
    rate: String(r.rate)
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

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
