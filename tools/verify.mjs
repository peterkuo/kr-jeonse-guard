import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('Class (A) KR region-locked UI supports ko + en and falls back safely to en', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'ko']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(detectLanguage(['ko-KR']), 'ko');
  assert.equal(detectLanguage(['pl-PL', 'ko-KR']), 'en');
  assert.equal(detectLanguage(['zh-TW']), 'en');
  assert.equal(detectLanguage([], 'ko-KR'), 'ko');
  assert.equal(detectLanguage([], 'fr-CA'), 'en');
});

test('Jeonse risk ratio, HUG 126% rule, Banjeonse conversion, and super-priority repayment math', () => {
  const stubs = {
    RELEASE: 'v003',
    messages,
    matchLanguage: () => null,
    detectLanguage: () => 'ko',
    Option: class { constructor(text, value) { this.text = text; this.value = value; } },
    location: new URL('https://example.org/kr-jeonse-guard/'),
    history: { replaceState() {} },
    navigator: { languages: ['ko'], language: 'ko' },
    URLSearchParams,
    window: { addEventListener() {} },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: {
      documentElement: { lang: 'ko', dir: 'ltr' },
      getElementById: () => ({
        textContent: '',
        value: '',
        checked: false,
        hidden: false,
        disabled: false,
        dataset: {},
        options: [{ textContent: '' }],
        add() {},
        addEventListener() {},
        setAttribute() {},
        removeAttribute() {},
        replaceChildren() {},
        style: {},
        classList: { add() {}, remove() {} }
      }),
      querySelector: () => ({ open: false, showModal() {} }),
      querySelectorAll: () => [],
      createElement: () => ({ textContent: '' })
    }
  };
  const ctx = { ...stubs, globalThis: null };
  ctx.globalThis = ctx;
  runInNewContext(read('calc-kit.js'), ctx);
  runInNewContext(read('calc-descriptor.js'), ctx);
  runInNewContext(read('app.js') + '\nthis.__computeAudit = computeAudit;\nthis.__computeAuditFromKrw = computeAuditFromKrw;\nthis.__LAW_META = LAW_META;\nthis.__cloneState = cloneState;\nthis.__loadState = loadState;\nthis.__manwonRawToKrw = manwonRawToKrw;', ctx);
  const compute = ctx.__computeAudit;
  const computeKrw = ctx.__computeAuditFromKrw;

  // All 5 LAW-SPEC.md official spot checks (exact KRW)
  const spots = [
    [{ region: 'seoul', basis: 'official', propertyValueKrw: '200000000', seniorMortgageKrw: '0', jeonseDepositKrw: '250000000', monthlyRentKrw: '0', conversionRatePct: '5.00' }, 252000000n, true, 0n],
    [{ region: 'seoul', basis: 'official', propertyValueKrw: '200000000', seniorMortgageKrw: '0', jeonseDepositKrw: '260000000', monthlyRentKrw: '0', conversionRatePct: '5.00' }, 252000000n, false, 8000000n],
    [{ region: 'seoul', basis: 'official', propertyValueKrw: '200000000', seniorMortgageKrw: '50000000', jeonseDepositKrw: '202000000', monthlyRentKrw: '0', conversionRatePct: '5.00' }, 252000000n, true, 0n],
    [{ region: 'seoul', basis: 'official', propertyValueKrw: '200000000', seniorMortgageKrw: '100000000', jeonseDepositKrw: '180000000', monthlyRentKrw: '0', conversionRatePct: '5.00' }, 252000000n, false, 28000000n],
    [{ region: 'seoul', basis: 'official', propertyValueKrw: '300000000', seniorMortgageKrw: '0', jeonseDepositKrw: '350000000', monthlyRentKrw: '0', conversionRatePct: '5.00' }, 378000000n, true, 0n]
  ];
  for (const [inp, cap, elig, excess] of spots) {
    const r = computeKrw(inp);
    assert.equal(r.actionsAllowed, true);
    assert.equal(r.snapshot.outputs.maxTotalDebtAndDepositKrw, cap);
    assert.equal(r.snapshot.outputs.eligible, elig);
    assert.equal(r.snapshot.outputs.excessKrw, excess);
  }

  // LAW_META & reviewDue check (2027-01-01 not overdue yet; 2027-01-02 triggers notice)
  assert.equal(ctx.__LAW_META.reviewDue, '2027-01-01');
  assert.equal(ctx.CalculatorKit.checkLawReviewDue(ctx.__LAW_META, new Date('2027-01-01T12:00:00Z')).due, false);
  assert.equal(ctx.CalculatorKit.checkLawReviewDue(ctx.__LAW_META, new Date('2027-01-02T12:00:00Z')).due, true);

  // Safe Seoul market case: 5억 시세, 5000만 근저당, 2.6억 보증금 -> 62.0% Safe
  const safe = compute({
    region: 'seoul', basis: 'market', propertyValue: 50000, seniorMortgage: 5000,
    depositAmount: 26000, monthlyRent: 0, conversionRate: 5.0
  });
  assert.equal(safe.ok, true);
  assert.equal(safe.level, 'safe');
  assert.equal(safe.hugPass, true);
  assert.equal(safe.eligible, false);
  assert.ok(Math.abs(safe.totalRatio - 62) < 0.01);

  // Risky Villa HUG 126% breach: 1.8억 공시가격 -> HUG 인정가 2.52억, HUG 126% 상한 2.268억
  // 6000만 근저당 + 1.95억 보증금 = 2.55억 > 2.268억 (exceeds 126% cap & 100% of recognized)
  const risky = compute({
    region: 'metro_overcrowded', basis: 'official', propertyValue: 18000, seniorMortgage: 6000,
    depositAmount: 19500, monthlyRent: 0, conversionRate: 5.0
  });
  assert.equal(risky.ok, true);
  assert.equal(risky.hugCeiling, 18000 * 1.26);
  assert.equal(risky.hugPass, false);
  assert.equal(risky.level, 'critical');
  assert.equal(risky.auction75Recoverable, 12900);
  assert.equal(risky.auction75Unrecovered, 6600);

  // Banjeonse small tenant in Seoul: 1.2억 보증금 + 65만원 월세 (5.0% 전환율 -> +1.56억 = 2.76억 환산)
  // Super-priority eligibility uses pure deposit 1.2억 <= 1.65억 -> eligible, max 5,500만원
  const ban = compute({
    region: 'seoul', basis: 'market', propertyValue: 35000, seniorMortgage: 8000,
    depositAmount: 12000, monthlyRent: 65, conversionRate: 5.0
  });
  assert.equal(ban.ok, true);
  assert.equal(ban.eligible, true);
  assert.equal(ban.maxProtected, 5500);
  assert.equal(Math.round(ban.convertedJeonse), 27600);

  // KR-JEONSE-GUARD-P1-001: 0% conversion rate MUST be rejected (never clamped to 0.5%)
  const zeroRate = compute({
    region: 'seoul', basis: 'market', propertyValue: 35000, seniorMortgage: 8000,
    depositAmount: 12000, monthlyRent: 65, conversionRate: 0
  });
  assert.equal(zeroRate.ok, false);
  assert.equal(zeroRate.errorField, 'conversionRatePct');
  assert.equal(zeroRate.convertedJeonse, null);

  // 1/2 property value cap check: 8000만 주택, 보증금 5000만 (Seoul cap 5500만 -> capped at 4000만)
  const halfCapped = compute({
    region: 'seoul', basis: 'market', propertyValue: 8000, seniorMortgage: 0,
    depositAmount: 5000, monthlyRent: 0, conversionRate: 5.0
  });
  assert.equal(halfCapped.ok, true);
  assert.equal(halfCapped.eligible, true);
  assert.equal(halfCapped.maxProtected, 4000);

  // Exact string scaling helper (no float drift)
  assert.equal(ctx.__manwonRawToKrw('18,000.5'), '180005000');
  assert.equal(ctx.__manwonRawToKrw('０'), '0');
  assert.equal(ctx.__manwonRawToKrw('12.12345'), '12.12345');
  assert.equal(ctx.__manwonRawToKrw('-5'), '-5');
});

test('storage schema v1 migration and rollback round-trip keeps all fields and checklist intact', () => {
  const saved = {
    schemaVersion: 1,
    region: 'metro_overcrowded',
    basis: 'official',
    propertyValue: 22000,
    seniorMortgage: 3000,
    depositAmount: 19000,
    monthlyRent: 40,
    conversionRate: 4.5,
    checklist: { chk1: true, chk2: false, chk3: true, chk4: true, chk5: false, chk6: true, chk7: false }
  };
  const store = new Map([['kr-jeonse-guard.state.v1', JSON.stringify(saved)]]);
  const stubs = {
    RELEASE: 'v003',
    messages,
    matchLanguage: () => null,
    detectLanguage: () => 'ko',
    Option: class { constructor(text, value) { this.text = text; this.value = value; } },
    location: new URL('https://example.org/kr-jeonse-guard/'),
    history: { replaceState() {} },
    navigator: { languages: ['ko'], language: 'ko' },
    URLSearchParams,
    window: { addEventListener() {} },
    localStorage: {
      getItem: k => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
      removeItem: k => store.delete(k)
    },
    document: {
      documentElement: { lang: 'ko', dir: 'ltr' },
      getElementById: () => ({
        textContent: '', value: '', checked: false, hidden: false, disabled: false,
        dataset: {}, options: [{ textContent: '' }], add() {}, addEventListener() {},
        setAttribute() {}, removeAttribute() {}, replaceChildren() {}, style: {},
        classList: { add() {}, remove() {} }
      }),
      querySelector: () => ({ open: false, showModal() {} }),
      querySelectorAll: () => [],
      createElement: () => ({ textContent: '' })
    }
  };
  const ctx = { ...stubs, globalThis: null };
  ctx.globalThis = ctx;
  runInNewContext(read('calc-kit.js'), ctx);
  runInNewContext(read('calc-descriptor.js'), ctx);
  runInNewContext(read('app.js') + '\nthis.__loadState = loadState;\nthis.__cloneState = cloneState;', ctx);
  const loaded = ctx.__loadState();
  assert.deepEqual(JSON.parse(JSON.stringify(loaded.state)), saved);
  // Modify and persist (simulate upgraded session), verify backward v1 JSON shape compatibility
  const updated = ctx.__cloneState({ ...loaded.state, depositAmount: 20000, checklist: { ...loaded.state.checklist, chk7: true } });
  assert.equal(updated.schemaVersion, 1);
  assert.equal(updated.depositAmount, 20000);
  assert.equal(updated.checklist.chk7, true);
  assert.equal(updated.checklist.chk1, true);
  assert.deepEqual(Object.keys(updated).sort(), Object.keys(saved).sort());
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));
  assert.equal(html.split("<a id=\"moreApps\" href=\"https://peterkuo.github.io/webApps/\" target=\"_blank\" rel=\"noopener noreferrer\">Web Apps ↗</a>").length, 2);
  const stripped = html.replace("<a id=\"moreApps\" href=\"https://peterkuo.github.io/webApps/\" target=\"_blank\" rel=\"noopener noreferrer\">Web Apps ↗</a>", '').replace(/<a id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"]*" target="_blank" rel="noopener noreferrer" data-text="feedback">[^<]*<\/a>/g, '');
  assert.doesNotMatch(stripped, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {
    document: {
      addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
      getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
    }
  });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true, false]) {
    const link = { href: './offline.html' };
    const urls = [];
    runInNewContext(read('version.js') + '\n' + read('download.js'), {
      document: { getElementById: () => link, addEventListener() {} },
      installedMode: true, window: { caches: {} }, navigator: { serviceWorker: { ready: Promise.resolve({ scope: 'https://example.org/app/' }) } },
      caches: {
        match: async (url, options) => {
          assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
          return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
        }
      },
      URL: { createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; } }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match: async () => version(installed),
    addAll: async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {
    registration: { scope: 'https://example.org/app/' },
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting() {}, clients: { claim() {} }
  };
  runInNewContext(read('sw.js'), {
    self, Request: class {},
    caches: { open: async () => cache, keys: async () => ['webapp:https://example.org/other/:manual'] },
    fetch: async url => { calls.push(url); return version(online); }
  });
  let ready;
  const event = { waitUntil(p) { ready = p; }, ports: [{ postMessage: n => replies.push(n) }] };
  for (const stage of ['install', 'activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2, 3, 4]) {
    events.message({ ...event, data: 'check-and-update' });
    await ready;
  }
  assert.deepEqual(calls, ['./version.js', './version.js', 'install', './version.js', 'install']);
  assert.deepEqual(replies, [2, 3, null]);
  assert.equal(installed, 3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false, true]) {
    let checks = 0, reloads = 0;
    const hint = { dataset: { text: "browserUpdates" } };
    const elements = {
      update: {}, updateStatus: { dataset: {} }, language: { addEventListener() {} },
      trash: { disabled: !busy }, undo: { disabled: true }
    };
    const document = {
      documentElement: { lang: 'en' }, visibilityState: 'visible',
      getElementById: id => elements[id], querySelector: q => q === '[data-text="browserUpdates"]' ? hint : q === 'dialog' ? { open: true } : null
    };
    const active = {
      postMessage(message, [port]) {
        assert.equal(message, 'check-and-update');
        checks++;
        port.postMessage(10);
      }
    };
    const navigator = { standalone: true, serviceWorker: { controller: active, register: async () => ({}), ready: Promise.resolve({ active }) } };
    runInNewContext(read('site.js'), {
      document, navigator, messages, RELEASE: 'v009', count: busy ? 1 : 0,
      matchLanguage: () => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location: { protocol: 'https:', search: '', reload: () => reloads++ }
    });
    assert.equal(hint.dataset.text, 'updates');
    assert.equal(hint.textContent, messages.en.updates);
    assert.equal(checks, 0);
    await elements.update.onclick();
    assert.equal(checks, 1);
    assert.equal(reloads, busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent, messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names', t => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.equal(Object.keys(names).length, 18);
  if (Object.values(names).every(name => name === '')) {
    return t.skip('Starter only. Fill all 18 names in tools/directory-names.json before publishing.');
  }
  validateDirectoryNames(names, 'kr-jeonse-guard');
});

test('browser launches advance independently from installed windows, including offline retries', async () => {
  const scope = 'https://example.org/app/';
  const events = {}, state = { manual: 1, browser: 1 };
  let online = 2, checks = 0, broken = false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { if (broken) throw Error('offline'); state[mode(key)] = online; }
    }),
    match: async (file, { cacheName }) => new Response('<head></head><script src="./app.js"></script>' + state[mode(cacheName)])
  };
  const self = { registration: { scope }, addEventListener(k, fn) { events[k] = fn; } };
  runInNewContext(read('sw.js'), {
    self, caches, Request: class {}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => { checks++; return version(online); }
  });
  async function open(search) {
    let result;
    events.fetch({ request: { url: scope + search, mode: 'navigate', method: 'GET' }, respondWith(p) { result = p; } });
    return (await result).text();
  }
  assert.match(await open('?lang=ko'), /navigator.standalone/);
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 0);
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 1);
  online = 3; broken = true;
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 2);
  broken = false;
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 2);
  assert.match(await open('?__launch=browser'), /__assets=browser.*3$/);
  assert.deepEqual(state, { manual: 1, browser: 3 });
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/kr-jeonse-guard/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ko&room=private#private', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/kr-jeonse-guard/');
    assert.equal(u.searchParams.get('t'), 'kr-jeonse-guard');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///kr-jeonse-guard/index.html', 'http://localhost/kr-jeonse-guard/',
    'https://example.org/kr-jeonse-guard/', entry + 'other.html', entry + 'offline.html', entry + 'nested/']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page, /src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker, /\.\/history\//);
  assert.doesNotMatch(read('offline.html'), /id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle', 'pastCurrent', 'pastHint', 'openPast', 'savePast', 'pastAll',
      'pastLoading', 'pastEmpty', 'pastUnavailable']) assert.ok(t[key]?.trim(), key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version, /^v\d{3,}$/);
  for (const { version, date, commit } of rows) {
    assert.match(version, /^v\d{3,}$/);
    assert.ok(!blocked.includes(version), version + ' is blocked');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit, /^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number > 0 && number < previous);
    previous = number;
    const file = version + '.html';
    files.push(file);
    const html = read('history/' + file);
    assert.ok(html.includes("const RELEASE = '" + version + "';"));
    assert.match(html, /Content-Security-Policy.*default-src 'none'/);
    assert.match(html, /MIT License/);
    assert.doesNotMatch(html, /serviceWorker|goatcounter|indexedDB|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/localStorage\.\w+\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:kr-jeonse-guard:" + version + ":' + "), file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(), files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html + 'fetch(url)', version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html + 'localStorage.clear()', version, license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});
