/* 2026 연말정산 시뮬레이터
   자녀(출생연도·예체능 학원비) · 카드 · 보육수당 비과세 · 월세 · 고향사랑기부금 · 연금저축
   + 표준세액공제(13만 원) vs 특별소득·세액공제 택일 자동 선택 (소득세법 §59의4 ⑨) */
(function () {
  'use strict';
  var M = window.MCH;
  var $ = function (id) { return document.getElementById(id); };
  var list = $('children-list');

  function numOf(v) {
    var n = parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  }

  function childRows() {
    return Array.prototype.map.call(list.querySelectorAll('.child-row'), function (row) {
      var y = parseInt(row.querySelector('.child-year').value, 10);
      var artsEl = row.querySelector('.child-arts');
      var a = artsEl ? numOf(artsEl.value) : 0;
      return { year: isFinite(y) ? y : 0, arts: Math.max(0, a) * 10000 };
    }).filter(function (r) { return r.year > 0; });
  }

  function years() {
    return childRows().map(function (r) { return r.year; });
  }

  function badgeFor(y) {
    var age = 2026 - y;
    if (y === 2026) return { text: '출산공제', cls: 'new' };
    if (y === 2017) return { text: '2017년생 제외', cls: 'off' };
    if (age < 9) return { text: (age >= 0 ? age + '세 · 대상 아님' : '대상 아님'), cls: 'off' };
    if (age > 20) return { text: '20세 초과', cls: 'off' };
    return { text: '공제대상', cls: '' };
  }

  function refreshBadges() {
    Array.prototype.forEach.call(list.querySelectorAll('.child-row'), function (row, idx) {
      var input = row.querySelector('.child-year');
      var arts = row.querySelector('.child-arts');
      var b = row.querySelector('[data-badge]');
      var y = parseInt(input.value, 10);
      input.setAttribute('aria-label', '자녀 ' + (idx + 1) + ' 출생연도');
      if (arts) arts.setAttribute('aria-label', '자녀 ' + (idx + 1) + ' 예체능 학원비 연간 만원');
      var del = row.querySelector('.child-del');
      if (del) del.setAttribute('aria-label', '자녀 ' + (idx + 1) + ' 삭제');
      if (!isFinite(y) || y < 1900) { b.textContent = '연도 입력'; b.className = 'child-badge off'; return; }
      var info = badgeFor(y);
      b.textContent = info.text;
      b.className = 'child-badge' + (info.cls ? ' ' + info.cls : '');
    });
  }

  function artsEligibleHint(row) {
    var hint = row.querySelector('.child-arts-hint');
    if (!hint) return;
    var y = parseInt(row.querySelector('.child-year').value, 10);
    if (!isFinite(y) || y < 1900) { hint.textContent = ''; return; }
    var age = 2026 - y;
    hint.textContent = (age >= 0 && age < 9) ? '예체능 학원비 공제 대상(9세 미만)' : '9세 이상 → 예체능 학원비 공제 없음';
  }

  function addChild(value, arts, noFocus) {
    var row = document.createElement('div');
    row.className = 'child-row';
    row.innerHTML = '<div class="child-input"><input class="child-year" type="number" inputmode="numeric" min="1980" max="2026" step="1" value="' + (value || '') + '" aria-label="자녀 출생연도"><span class="input-suffix">년생</span></div>' +
      '<span class="child-badge" data-badge>연도 입력</span>' +
      '<button class="icon-btn child-del" type="button" aria-label="자녀 삭제">✕</button>' +
      '<div class="child-arts-wrap"><span class="child-arts-lb">예체능 학원비(연)</span>' +
      '<div class="child-input"><input class="child-arts" type="number" inputmode="numeric" min="0" max="5000" step="10" value="' + (arts || '') + '" aria-label="자녀 예체능 학원비 연간 만원"><span class="input-suffix">만원</span></div>' +
      '<span class="child-arts-hint"></span></div>';
    list.appendChild(row);
    bindRow(row);
    refreshBadges();
    var input = row.querySelector('.child-year');
    if (!value && !noFocus) input.focus();
    calc();
  }

  function bindRow(row) {
    row.querySelector('.child-year').addEventListener('input', function () { refreshBadges(); calc(); });
    var arts = row.querySelector('.child-arts');
    if (arts) arts.addEventListener('input', calc);
    row.querySelector('.child-del').addEventListener('click', function () {
      if (list.querySelectorAll('.child-row').length <= 1) { row.querySelector('.child-year').value = ''; var a = row.querySelector('.child-arts'); if (a) a.value = ''; }
      else { row.remove(); }
      refreshBadges(); calc();
    });
  }

  Array.prototype.forEach.call(list.querySelectorAll('.child-row'), bindRow);
  $('add-child').addEventListener('click', function () { addChild(''); });

  function calc() {
    refreshBadges();
    Array.prototype.forEach.call(list.querySelectorAll('.child-row'), artsEligibleHint);

    var grossTotal = Math.max(0, M.numOf($('ye-gross')) * 10000);
    var family = M.clamp(Math.floor(M.numOf($('ye-family')) || 1), 1, 11);
    var rows = childRows();
    var ys = rows.map(function (r) { return r.year; });
    var eligible = ys.filter(function (y) { return M.childEligible(y, 2026); }).length;
    var under6 = ys.filter(function (y) { var a = 2026 - y; return a >= 0 && a <= 6; }).length;
    var cardChildren = ys.filter(function (y) { return (2026 - y) <= 20; }).length;

    var childcarePaid = Math.max(0, M.numOf($('ye-childcare')) * 10000);   // 보육수당 월액
    var cc = M.childcareExemption(childcarePaid, under6);
    var gross = Math.max(0, grossTotal - cc.exempt);                        // 비과세 차감 후 총급여

    var ins = M.insurance(gross);
    var insPension = ins.annual.pension;
    var insHealth = ins.annual.health + ins.annual.ltc + ins.annual.employ;
    var earnedDed = M.earnedDeduction(gross);
    var basic = family * 1500000;

    var cardIn = {
      gross: gross,
      credit: Math.max(0, M.numOf($('ye-credit')) * 10000),
      debit: Math.max(0, M.numOf($('ye-debit')) * 10000),
      market: Math.max(0, M.numOf($('ye-market')) * 10000),
      transit: Math.max(0, M.numOf($('ye-transit')) * 10000),
      children: cardChildren
    };
    var card = M.cardDeduction(cardIn);
    var cardAmt = card.amount;

    var childBase = M.childCredit(eligible);
    var sorted = ys.slice().sort(function (a, b) { return a - b; });
    var birth = 0;
    ys.forEach(function (y) {
      if (y === 2026) birth += M.birthCredit(sorted.indexOf(y) + 1);
    });
    var childTotal = childBase + birth;
    var pension = M.annuityCredit(Math.max(0, M.numOf($('ye-pension')) * 10000), gross);
    var edu = M.educationCredit(rows.map(function (r) { return { birthYear: r.year, arts: r.arts }; }));
    var rent = M.rentCredit(Math.max(0, M.numOf($('ye-rent')) * 10000) * 12, gross);
    var home = M.hometownCredit(Math.max(0, M.numOf($('ye-hometown')) * 10000));

    /* 두 선택지: ① 특별공제(건강·장기요양·고용보험료 소득공제 + 교육비·월세 세액공제)
                  ② 표준세액공제(13만 원, 건강·장기요양·고용보험료·교육비·월세 포기)
       국민연금·카드·자녀·출산·연금계좌·근로소득세액공제·고향사랑기부금은 두 선택지 공통. */
    function floorWon(v) { return Math.floor(v + 1e-9); }
    var pensionCredit = floorWon(pension.credit);

    function runOption(insDed, specialCredit, useStandard, cardAmount) {
      var cAmt = (cardAmount === undefined) ? cardAmt : cardAmount;
      var tb = Math.max(0, gross - earnedDed - basic - insDed - cAmt);
      var ct = floorWon(M.taxOnBase(tb));                     // 원 미만 절사 (Python 엔진과 동일)
      var ec = floorWon(M.earnedCredit(ct, gross));
      var hc = Math.min(home.credit, ct);                     // 조특법 §58 ② 산출세액 한도
      var std = 0;
      if (useStandard) std = Math.min(130000, Math.max(0, ct - ec - childTotal - pensionCredit - hc));
      var raw = ec + childTotal + pensionCredit + hc + specialCredit + std;
      var total = Math.min(raw, ct);
      return { taxBase: tb, calcTax: ct, earned: ec, home: hc, std: std, special: specialCredit,
               creditTotal: total, creditRaw: raw, final: Math.max(0, ct - total), capped: raw > ct };
    }

    var optSpecial = runOption(ins.annual.total, edu.credit + rent.credit, false);
    var optStandard = runOption(insPension, 0, true);
    var strategy = optSpecial.final <= optStandard.final ? 'special' : 'standard';
    var chosen = strategy === 'special' ? optSpecial : optStandard;
    var finalTax = chosen.final;
    var insDeducted = strategy === 'special' ? ins.annual.total : insPension;

    M.out('out-final-tax', finalTax, { raw: true });
    M.out('out-final-month', finalTax / 12);
    M.out('out-local', finalTax * 0.1);
    M.text('out-eff-rate', M.pct(gross > 0 ? finalTax / gross * 100 : 0, 1));
    M.out('out-tax-base', chosen.taxBase);
    M.out('out-calc-tax', chosen.calcTax);
    M.out('out-child-credit', childTotal);
    M.out('out-earned-credit', chosen.earned);
    M.out('out-std-credit', chosen.std);
    M.out('out-edu-credit', strategy === 'special' ? edu.credit : 0);
    M.out('out-rent-credit', strategy === 'special' ? rent.credit : 0);
    M.out('out-home-credit', chosen.home);
    M.out('out-pension-credit', pensionCredit);
    M.out('out-card-ded', cardAmt);
    M.out('out-childcare', cc.exempt);
    M.out('out-final-tax-2', finalTax);
    M.text('out-child-note', eligible + '명' + (birth > 0 ? ' + 출산 ' + M.won(birth) : '') + (eligible === 0 && birth === 0 ? ' · 대상 없음' : ''));
    M.text('out-strategy-note', strategy === 'special'
      ? '표준세액공제(13만 원) 대신 특별소득공제(건강·장기요양·고용보험료)와 특별세액공제(교육비·월세)를 적용하는 편이 유리합니다 — 결정세액 ' + M.won(optSpecial.final) + ' vs 표준세액공제 선택 시 ' + M.won(optStandard.final) + '. 두 방식은 택일입니다(소득세법 §59의4 ⑨).'
      : '표준세액공제(13만 원, 적용 ' + M.won(chosen.std) + ')을 선택하는 편이 유리합니다 — 결정세액 ' + M.won(optStandard.final) + ' vs 특별공제 선택 시 ' + M.won(optSpecial.final) + '. 이 경우 건강·장기요양·고용보험료 소득공제와 교육비·월세 세액공제는 적용되지 않습니다.');
    var badge = $('out-badge');
    if (badge) badge.textContent = eligible > 0 ? '자녀 ' + eligible + '명 반영' : '2026 귀속';

    M.bars('out-bars', [
      { label: '근로소득', value: earnedDed, text: M.won(earnedDed) },
      { label: '기본공제', value: basic, text: M.won(basic), cls: 'a2' },
      { label: '보험료', value: insDeducted, text: M.won(insDeducted), cls: 'a3' },
      { label: '카드공제', value: cardAmt, text: M.won(cardAmt), cls: 'a4' }
    ]);

    /* 카드 한도 상태 */
    var status;
    if (card.total <= card.threshold && card.total > 0) {
      status = '아직 공제 문턱(총급여 25% = ' + M.won(card.threshold) + ')에 ' + M.won(card.threshold - card.total) + ' 부족합니다.';
    } else if (card.raw > card.base + card.extra) {
      status = '한도(' + M.won(card.baseLimit + card.extraLimit) + ')에 걸려 공제액이 제한되었습니다. 사용액을 더 늘려도 세금은 줄지 않습니다.';
    } else {
      status = '기본 한도 ' + M.won(card.baseLimit) + ' 중 ' + M.won(Math.min(card.raw, card.baseLimit)) + ' 사용 · 여유 ' + M.won(Math.max(0, card.baseLimit - Math.min(card.raw, card.baseLimit))) + '. 카드 공제로 줄어든 세금은 ' + M.won(finalWithCard(0) - finalTax) + '입니다.';
    }
    M.text('out-card-status', status);

    function finalWithCard(cardAmount) {
      var a = runOption(ins.annual.total, edu.credit + rent.credit, false, cardAmount);
      var b = runOption(insPension, 0, true, cardAmount);
      return Math.min(a.final, b.final);
    }

    /* 결제수단별 +100만 원 시뮬레이션 */
    var baseFinal = finalTax;
    function extra(kind) {
      var c = Object.assign({}, cardIn);
      c[kind] = c[kind] + 1000000;
      var cd = M.cardDeduction(c);
      var ft = finalWithCard(cd.amount);
      return { ded: cd.amount - cardAmt, tax: baseFinal - ft };
    }
    var rowsSim = [
      ['신용카드 100만 원', extra('credit')],
      ['체크·현금 100만 원', extra('debit')],
      ['전통시장 100만 원', extra('market')],
      ['대중교통 100만 원', extra('transit')]
    ];
    var body = $('mix-body');
    if (body) {
      body.innerHTML = rowsSim.map(function (r) {
        return '<tr><td>' + r[0] + '</td><td class="num">' + M.won(r[1].ded) + '</td><td class="num">' + M.won(r[1].tax) + '</td></tr>';
      }).join('');
    }
  }

  /* 사례 페이지에서 넘어온 조건 프리필 (?gross=7000&children=2017,2015&... ) */
  function applyQuery() {
    var qs;
    try { qs = new URLSearchParams(window.location.search); } catch (e) { return false; }
    if (!qs.toString()) return false;
    function setNum(id, key) {
      if (!qs.has(key)) return;
      var el = $(id);
      if (!el) return;
      var v = parseFloat(qs.get(key));
      if (isFinite(v)) el.value = String(v);
    }
    setNum('ye-gross', 'gross');
    if (qs.has('family')) {
      var fam = String(parseInt(qs.get('family'), 10));
      var sel = $('ye-family');
      if (sel && Array.prototype.some.call(sel.options, function (o) { return o.value === fam; })) sel.value = fam;
    }
    if (qs.has('children')) {
      list.innerHTML = '';
      var raw = qs.get('children') || '';
      raw.split(',').forEach(function (part) {
        part = part.trim();
        if (!part) return;
        var bits = part.split(':');
        var by = parseInt(bits[0], 10);
        var arts = bits.length > 1 ? parseFloat(bits[1]) : NaN;
        if (by > 0) addChild(String(by), (isFinite(arts) && arts > 0) ? String(arts) : '', true);
      });
      if (!list.querySelector('.child-row')) addChild('', '', true);
    }
    setNum('ye-credit', 'credit');
    setNum('ye-debit', 'debit');
    setNum('ye-market', 'market');
    setNum('ye-transit', 'transit');
    setNum('ye-pension', 'pension');
    setNum('ye-childcare', 'childcare');
    setNum('ye-rent', 'rent');
    setNum('ye-hometown', 'hometown');
    var note = $('out-prefill-note');
    if (note) note.style.display = 'flex';
    return true;
  }

  ['ye-gross', 'ye-family', 'ye-credit', 'ye-debit', 'ye-market', 'ye-transit', 'ye-pension',
   'ye-childcare', 'ye-rent', 'ye-hometown'].forEach(function (id) {
    var el = $(id);
    if (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); }
  });
  refreshBadges();
  applyQuery();
  calc();
})();
