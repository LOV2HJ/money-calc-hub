/* =========================================================
   calc-core.js — 2026년 세법·보험료 계산 엔진 (공용)
   모든 금액 단위: 원. 페이지 스크립트에서 만원 입력을 원으로 바꿔 넘깁니다.
   ========================================================= */
(function () {
  'use strict';
  var MCH = (window.MCH = window.MCH || {});
  MCH.YEAR = 2026;

  var nf = new Intl.NumberFormat('ko-KR');
  MCH.num = function (n) { return nf.format(Math.round(Number(n) || 0)); };
  MCH.won = function (n) { return nf.format(Math.round(Number(n) || 0)) + '원'; };
  MCH.pct = function (n, d) { d = (d === undefined) ? 1 : d; var m = Math.pow(10, d); return (Math.round((Number(n) || 0) * m) / m).toFixed(d) + '%'; };
  MCH.numOf = function (el) {
    if (!el) return 0;
    var v = parseFloat(String(el.value).replace(/[^0-9.\-]/g, ''));
    return isFinite(v) ? v : 0;
  };
  MCH.clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  MCH.floor10 = function (n) { return Math.floor(n / 10 + 1e-7) * 10; };

  /* ---------- 2026년 4대보험 ---------- */
  var INS = {
    pensionEmployee: 0.0475,   // 국민연금 총 9.5% 중 근로자 4.75%
    pensionMin: 410000,        // 2026.7~2027.6 기준소득월액 하한
    pensionMax: 6590000,       // 상한
    health: 0.03595,           // 건강보험 7.19% 중 근로자 3.595%
    ltcOfHealth: 0.1314,       // 장기요양 = 건강보험료 × 13.14%
    employ: 0.009              // 고용보험(실업급여) 1.8% 중 근로자 0.9%
  };
  MCH.INS = INS;

  MCH.insurance = function (annualTaxable) {
    var m = Math.max(0, annualTaxable) / 12;
    var pensionBase = MCH.clamp(m, INS.pensionMin, INS.pensionMax);
    var monthly = {
      pension: MCH.floor10(pensionBase * INS.pensionEmployee),
      health: MCH.floor10(m * INS.health),
      employ: MCH.floor10(m * INS.employ)
    };
    monthly.ltc = MCH.floor10(monthly.health * INS.ltcOfHealth);
    monthly.total = monthly.pension + monthly.health + monthly.ltc + monthly.employ;
    var annual = {
      pension: monthly.pension * 12,
      health: monthly.health * 12,
      ltc: monthly.ltc * 12,
      employ: monthly.employ * 12,
      total: monthly.total * 12
    };
    return { monthly: monthly, annual: annual, pensionBase: pensionBase };
  };

  /* ---------- 근로소득공제 (소득세법 §47) ---------- */
  MCH.earnedDeduction = function (gross) {
    if (gross <= 0) return 0;
    var d;
    if (gross <= 5000000) d = gross * 0.7;
    else if (gross <= 15000000) d = 3500000 + (gross - 5000000) * 0.4;
    else if (gross <= 45000000) d = 7500000 + (gross - 15000000) * 0.15;
    else if (gross <= 100000000) d = 12000000 + (gross - 45000000) * 0.05;
    else d = 14750000 + (gross - 100000000) * 0.02;
    return Math.min(d, 20000000, gross);
  };

  /* ---------- 기본세율 (2026년, 소득세법 §55) ---------- */
  var BRACKETS = [
    [14000000, 0.06, 0],
    [50000000, 0.15, 1260000],
    [88000000, 0.24, 5760000],
    [150000000, 0.35, 15440000],
    [300000000, 0.38, 19940000],
    [500000000, 0.40, 25940000],
    [1000000000, 0.42, 35940000],
    [Infinity, 0.45, 65940000]
  ];
  MCH.BRACKETS = BRACKETS;
  MCH.taxOnBase = function (base) {
    if (!(base > 0)) return 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      if (base <= BRACKETS[i][0]) return Math.max(0, base * BRACKETS[i][1] - BRACKETS[i][2]);
    }
    return 0;
  };
  MCH.marginalRate = function (base) {
    for (var i = 0; i < BRACKETS.length; i++) if (base <= BRACKETS[i][0]) return BRACKETS[i][1];
    return 0.45;
  };

  /* ---------- 근로소득세액공제 (소득세법 §59) ---------- */
  MCH.earnedCredit = function (tax, gross) {
    if (!(tax > 0)) return 0;
    var calc = tax <= 1300000 ? tax * 0.55 : 715000 + (tax - 1300000) * 0.3;
    var limit;
    if (gross <= 33000000) limit = 740000;
    else if (gross <= 70000000) limit = Math.max(660000, 740000 - (gross - 33000000) * 0.008);
    else if (gross <= 120000000) limit = Math.max(500000, 660000 - (gross - 70000000) * 0.5);
    else limit = Math.max(200000, 500000 - (gross - 120000000) * 0.5);
    return Math.min(calc, limit);
  };

  /* ---------- 자녀세액공제 (2026년 귀속) ----------
     2026년 4월 개정: 2026년 귀속분은 9세 이상, 2017년생은 경과규정에서 제외. */
  MCH.childEligible = function (birthYear, year) {
    year = year || 2026;
    var age = year - Number(birthYear);
    if (!birthYear) return false;
    if (birthYear === 2017) return false;
    return age >= 9 && age <= 20;
  };
  MCH.childCredit = function (n) {
    n = Math.max(0, Math.floor(n));
    if (n === 0) return 0;
    if (n === 1) return 250000;
    if (n === 2) return 550000;
    return 550000 + (n - 2) * 400000;
  };
  MCH.birthCredit = function (order) {
    if (!order || order < 1) return 0;
    if (order === 1) return 300000;
    if (order === 2) return 500000;
    return 700000;
  };

  /* ---------- 신용카드 등 소득공제 (조특법 §126의2, 2026년 사용분) ---------- */
  MCH.cardDeduction = function (o) {
    var gross = Math.max(0, o.gross || 0);
    var credit = Math.max(0, o.credit || 0);
    var debit = Math.max(0, o.debit || 0);
    var market = Math.max(0, o.market || 0);
    var transit = Math.max(0, o.transit || 0);
    var children = Math.max(0, o.children || 0);
    var threshold = gross * 0.25;
    var total = credit + debit + market + transit;
    var remaining = Math.max(0, threshold);
    function take(amt) { var u = Math.min(amt, remaining); remaining -= u; return u; }
    var uc = take(credit), ud = take(debit), um = take(market), ut = take(transit);
    var raw = (credit - uc) * 0.15 + (debit - ud) * 0.30 + (market - um) * 0.40 + (transit - ut) * 0.40;
    var baseLimit = gross <= 70000000
      ? (children >= 2 ? 4000000 : children === 1 ? 3500000 : 3000000)
      : (children >= 2 ? 3000000 : children === 1 ? 2750000 : 2500000);
    var special = (market - um) * 0.4 + (transit - ut) * 0.4;
    var extraLimit = gross <= 70000000 ? 3000000 : 2000000;
    var base = Math.min(raw, baseLimit);
    var extra = Math.min(Math.max(0, raw - baseLimit), special, extraLimit);
    return {
      amount: Math.floor(base + extra), raw: raw, base: base, extra: extra,
      baseLimit: baseLimit, extraLimit: extraLimit, special: special,
      threshold: threshold, total: total, over: Math.max(0, total - threshold),
      used: { credit: uc, debit: ud, market: um, transit: ut }
    };
  };

  /* ---------- 연금계좌 세액공제 ---------- */
  MCH.annuityCredit = function (paid, gross) {
    var rate = gross <= 55000000 ? 0.15 : 0.12;
    var base = Math.min(Math.max(0, paid || 0), 9000000);
    return { credit: base * rate, rate: rate, base: base };
  };

  /* ---------- 보육수당 비과세 (소득세법 §12 3호 머목 2, 2026년: 자녀 1명당 월 20만 원) ---------- */
  MCH.childcareExemption = function (monthlyPaid, under6Count) {
    var paid = Math.max(0, monthlyPaid || 0);
    var n = Math.max(0, Math.floor(under6Count || 0));
    var limitMonthly = 200000 * n;
    var exemptMonthly = Math.min(paid, limitMonthly);
    return { exempt: exemptMonthly * 12, limitMonthly: limitMonthly, exemptMonthly: exemptMonthly, under6: n };
  };

  /* ---------- 교육비 세액공제 — 예체능 학원·체육시설 (소득세법 §59의4 ③ 1호 마목, 2026 신설) ----------
     2026년 지출분부터 초등 1~2학년 또는 9세 미만(취학 전 포함) 자녀가 대상. 자녀 1명당 연 300만 원 한도, 15%. */
  MCH.educationCredit = function (entries) {
    var base = 0;
    var per = [];
    (entries || []).forEach(function (e) {
      var by = parseInt(e.birthYear, 10);
      var age = 2026 - by;
      var ok = by > 0 && age >= 0 && age < 9;
      var counted = ok ? Math.max(0, e.arts || 0) : 0;
      var capped = Math.min(counted, 3000000);
      base += capped;
      per.push({ birthYear: by, age: age, eligible: ok, counted: counted, base: capped });
    });
    return { credit: Math.floor(base * 0.15 + 1e-9), base: base, rate: 0.15, per: per };
  };

  /* ---------- 월세 세액공제 (조특법 §95의2, 2026년) ----------
     총급여 5,500만 원 이하 17%, 8,000만 원 이하 15%, 연 1,000만 원 한도.
     무주택 세대주 · 국민주택규모(85㎡ 이하) 또는 기준시가 4억 원 이하 주택 요건은 충족한다고 보고 계산한다. */
  MCH.RENT = { limit: 10000000, rateLow: 0.17, rateMid: 0.15, grossLow: 55000000, grossMax: 80000000 };
  MCH.rentCredit = function (annualRent, gross) {
    var rent = Math.max(0, annualRent || 0);
    if (rent <= 0) return { credit: 0, rate: 0, base: 0, reason: 'none' };
    if (gross > MCH.RENT.grossMax) return { credit: 0, rate: 0, base: 0, reason: 'over_income' };
    var rate = gross <= MCH.RENT.grossLow ? MCH.RENT.rateLow : MCH.RENT.rateMid;
    var base = Math.min(rent, MCH.RENT.limit);
    return { credit: Math.floor(base * rate + 1e-9), rate: rate, base: base, reason: 'ok' };
  };

  /* ---------- 고향사랑기부금 세액공제 (조특법 §58 ①, 2026년 기부분: 10만~20만 원 40%) ---------- */
  MCH.hometownCredit = function (amount) {
    var a = Math.max(0, Math.min(Number(amount) || 0, 20000000));
    if (a <= 0) return { credit: 0, amount: 0 };
    var credit = Math.min(a, 100000) * 100 / 110;
    if (a > 100000) {
      var over = a - 100000;
      credit += Math.min(over, 100000) * 0.40 + Math.max(0, over - 100000) * 0.15;
    }
    return { credit: Math.floor(credit + 1e-9), amount: a };
  };

  /* ---------- 주담대 상환 ---------- */
  MCH.paymentEqual = function (P, annualRate, months) {
    if (P <= 0 || months <= 0) return 0;
    var i = annualRate / 12;
    if (i === 0) return P / months;
    return P * i / (1 - Math.pow(1 + i, -months));
  };
  MCH.totalInterestEqual = function (P, annualRate, months) {
    if (P <= 0 || months <= 0) return 0;
    return MCH.paymentEqual(P, annualRate, months) * months - P;
  };
  /* 원금균등: 첫 달 상환액, 1년차 원리금, 총 이자 */
  MCH.principalPlan = function (P, annualRate, months) {
    if (P <= 0 || months <= 0) return { first: 0, last: 0, totalInterest: 0, year1: 0, monthlyPrincipal: 0 };
    var i = annualRate / 12;
    var mp = P / months;
    var first = mp + P * i;
    var last = mp + mp * i;
    var totalInterest = P * i * (months + 1) / 2;
    var interestFirst12 = i * P * (12 - (66 / months));
    if (months < 12) interestFirst12 = totalInterest;
    var year1 = mp * Math.min(12, months) + interestFirst12;
    return { first: first, last: last, totalInterest: totalInterest, year1: year1, monthlyPrincipal: mp };
  };

  /* ---------- 중개보수 (공인중개사법 시행규칙 별표1, 주택 임대차) ---------- */
  MCH.brokerRate = function (dealAmount) {
    // dealAmount: 원
    if (dealAmount < 50000000) return { rate: 0.005, cap: 200000, label: '5천만 원 미만' };
    if (dealAmount < 100000000) return { rate: 0.004, cap: 300000, label: '5천만~1억 원' };
    if (dealAmount < 600000000) return { rate: 0.003, cap: Infinity, label: '1억~6억 원' };
    if (dealAmount < 1200000000) return { rate: 0.004, cap: Infinity, label: '6억~12억 원' };
    if (dealAmount < 1500000000) return { rate: 0.005, cap: Infinity, label: '12억~15억 원' };
    return { rate: 0.006, cap: Infinity, label: '15억 원 이상' };
  };

  /* ---------- 출력 헬퍼 ---------- */
  MCH.out = function (id, value, opts) {
    var el = document.getElementById(id);
    if (!el) return;
    opts = opts || {};
    var v = Math.round(Number(value) || 0);
    el.dataset.value = String(v);
    if (opts.text !== undefined) el.textContent = opts.text;
    else if (opts.raw) el.textContent = nf.format(v);
    else el.textContent = nf.format(v) + '원';
  };
  MCH.text = function (id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  MCH.el = function (id) { return document.getElementById(id); };

  MCH.bars = function (id, rows) {
    var box = document.getElementById(id);
    if (!box) return;
    var max = 0;
    rows.forEach(function (r) { max = Math.max(max, Math.abs(r.value)); });
    box.innerHTML = rows.map(function (r) {
      var pct = max > 0 ? Math.max(1.2, Math.abs(r.value) / max * 100) : 0;
      return '<div class="bar-row"><span class="bl">' + r.label + '</span>' +
        '<span class="bar-track"><span class="bar-fill ' + (r.cls || '') + '" style="width:' + pct.toFixed(1) + '%"></span></span>' +
        '<span class="bv">' + (r.text || MCH.won(r.value)) + '</span></div>';
    }).join('');
  };

  MCH.badge = function (id, text, tone) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = 'result-badge' + (tone ? ' ' + tone : '');
  };
})();
