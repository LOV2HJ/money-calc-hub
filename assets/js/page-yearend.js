/* 2026 연말정산 자녀·카드 공제 시뮬레이터 */
(function () {
  'use strict';
  var M = window.MCH;
  var $ = function (id) { return document.getElementById(id); };
  var list = $('children-list');

  function years() {
    return Array.prototype.map.call(list.querySelectorAll('.child-year'), function (i) {
      var v = parseInt(i.value, 10);
      return isFinite(v) ? v : 0;
    }).filter(function (v) { return v > 0; });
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
      var b = row.querySelector('[data-badge]');
      var y = parseInt(input.value, 10);
      input.setAttribute('aria-label', '자녀 ' + (idx + 1) + ' 출생연도');
      var del = row.querySelector('.child-del');
      if (del) del.setAttribute('aria-label', '자녀 ' + (idx + 1) + ' 삭제');
      if (!isFinite(y) || y < 1900) { b.textContent = '연도 입력'; b.className = 'child-badge off'; return; }
      var info = badgeFor(y);
      b.textContent = info.text;
      b.className = 'child-badge' + (info.cls ? ' ' + info.cls : '');
    });
  }

  function addChild(value) {
    var row = document.createElement('div');
    row.className = 'child-row';
    row.innerHTML = '<div class="child-input"><input class="child-year" type="number" inputmode="numeric" min="1980" max="2026" step="1" value="' + (value || '') + '" aria-label="자녀 출생연도"><span class="input-suffix">년생</span></div>' +
      '<span class="child-badge" data-badge>연도 입력</span>' +
      '<button class="icon-btn child-del" type="button" aria-label="자녀 삭제">✕</button>';
    list.appendChild(row);
    bindRow(row);
    refreshBadges();
    var input = row.querySelector('input');
    if (!value) input.focus();
    calc();
  }

  function bindRow(row) {
    row.querySelector('.child-year').addEventListener('input', function () { refreshBadges(); calc(); });
    row.querySelector('.child-del').addEventListener('click', function () {
      if (list.querySelectorAll('.child-row').length <= 1) { row.querySelector('.child-year').value = ''; }
      else { row.remove(); }
      refreshBadges(); calc();
    });
  }

  Array.prototype.forEach.call(list.querySelectorAll('.child-row'), bindRow);
  $('add-child').addEventListener('click', function () { addChild(''); });

  function calc() {
    refreshBadges();
    var gross = Math.max(0, M.numOf($('ye-gross')) * 10000);
    var family = M.clamp(Math.floor(M.numOf($('ye-family')) || 1), 1, 11);
    var ys = years();
    var eligible = ys.filter(function (y) { return M.childEligible(y, 2026); }).length;

    var ins = M.insurance(gross);
    var earnedDed = M.earnedDeduction(gross);
    var basic = family * 1500000;
    var cardIn = {
      gross: gross,
      credit: Math.max(0, M.numOf($('ye-credit')) * 10000),
      debit: Math.max(0, M.numOf($('ye-debit')) * 10000),
      market: Math.max(0, M.numOf($('ye-market')) * 10000),
      transit: Math.max(0, M.numOf($('ye-transit')) * 10000),
      children: eligible
    };
    var card = M.cardDeduction(cardIn);

    var childBase = M.childCredit(eligible);
    var sorted = ys.slice().sort(function (a, b) { return a - b; });
    var birth = 0;
    ys.forEach(function (y) {
      if (y === 2026) birth += M.birthCredit(sorted.indexOf(y) + 1);
    });
    var childTotal = childBase + birth;
    var pension = M.annuityCredit(Math.max(0, M.numOf($('ye-pension')) * 10000), gross);

    var taxBase = Math.max(0, gross - earnedDed - basic - ins.annual.total - card.amount);
    var calcTax = M.taxOnBase(taxBase);
    var earnedCredit = M.earnedCredit(calcTax, gross);
    var std = Math.min(130000, Math.max(0, calcTax - childTotal - pension.credit - earnedCredit));
    var finalTax = Math.max(0, calcTax - childTotal - pension.credit - earnedCredit - std);

    function taxWith(o) {
      var tb = Math.max(0, gross - earnedDed - basic - ins.annual.total - o.card);
      var ct = M.taxOnBase(tb);
      var ec = M.earnedCredit(ct, gross);
      var st = Math.min(130000, Math.max(0, ct - o.child - o.pension - ec));
      return Math.max(0, ct - o.child - o.pension - ec - st);
    }
    var baseArgs = { card: card.amount, child: childTotal, pension: pension.credit };
    var saveCard = taxWith({ card: 0, child: childTotal, pension: pension.credit }) - finalTax;
    var saveChild = taxWith({ card: card.amount, child: 0, pension: pension.credit }) - finalTax;

    M.out('out-final-tax', finalTax, { raw: true });
    M.out('out-final-month', finalTax / 12);
    M.out('out-local', finalTax * 0.1);
    M.text('out-eff-rate', M.pct(gross > 0 ? finalTax / gross * 100 : 0, 1));
    M.out('out-tax-base', taxBase);
    M.out('out-calc-tax', calcTax);
    M.out('out-child-credit', childTotal);
    M.out('out-earned-credit', earnedCredit);
    M.out('out-std-credit', std);
    M.out('out-pension-credit', pension.credit);
    M.out('out-card-ded', card.amount);
    M.out('out-final-tax-2', finalTax);
    M.text('out-child-note', eligible + '명' + (birth > 0 ? ' + 출산 ' + M.won(birth) : '') + (eligible === 0 && birth === 0 ? ' · 대상 없음' : ''));

    M.bars('out-bars', [
      { label: '근로소득', value: earnedDed, text: M.won(earnedDed) },
      { label: '기본공제', value: basic, text: M.won(basic), cls: 'a2' },
      { label: '보험료', value: ins.annual.total, text: M.won(ins.annual.total), cls: 'a3' },
      { label: '카드공제', value: card.amount, text: M.won(card.amount), cls: 'a4' }
    ]);

    /* 카드 한도 상태 */
    var status;
    if (card.total <= card.threshold && card.total > 0) {
      status = '아직 공제 문턱(총급여 25% = ' + M.won(card.threshold) + ')에 ' + M.won(card.threshold - card.total) + ' 부족합니다.';
    } else if (card.raw > card.base + card.extra) {
      status = '한도(' + M.won(card.baseLimit + card.extraLimit) + ')에 걸려 공제액이 제한되었습니다. 사용액을 더 늘려도 세금은 줄지 않습니다.';
    } else {
      status = '기본 한도 ' + M.won(card.baseLimit) + ' 중 ' + M.won(Math.min(card.raw, card.baseLimit)) + ' 사용 · 여유 ' + M.won(Math.max(0, card.baseLimit - Math.min(card.raw, card.baseLimit))) + '. 카드 공제로 줄어든 세금은 ' + M.won(saveCard) + '입니다.';
    }
    M.text('out-card-status', status);

    /* 결제수단별 +100만 원 시뮬레이션 */
    var baseFinal = finalTax;
    function extra(kind) {
      var c = Object.assign({}, cardIn);
      c[kind] = c[kind] + 1000000;
      var cd = M.cardDeduction(c);
      var ft = taxWith({ card: cd.amount, child: childTotal, pension: pension.credit });
      return { ded: cd.amount - card.amount, tax: baseFinal - ft };
    }
    var rows = [
      ['신용카드 100만 원', extra('credit')],
      ['체크·현금 100만 원', extra('debit')],
      ['전통시장 100만 원', extra('market')],
      ['대중교통 100만 원', extra('transit')]
    ];
    var body = $('mix-body');
    if (body) {
      body.innerHTML = rows.map(function (r) {
        return '<tr><td>' + r[0] + '</td><td class="num">' + M.won(r[1].ded) + '</td><td class="num">' + M.won(r[1].tax) + '</td></tr>';
      }).join('');
    }
    var badge = $('out-badge');
    if (badge) badge.textContent = eligible > 0 ? '자녀 ' + eligible + '명 반영' : '2026 귀속';
  }

  ['ye-gross', 'ye-family', 'ye-credit', 'ye-debit', 'ye-market', 'ye-transit', 'ye-pension'].forEach(function (id) {
    var el = $(id);
    if (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); }
  });
  refreshBadges();
  calc();
})();
