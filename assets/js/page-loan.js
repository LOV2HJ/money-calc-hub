/* 주택담보대출 DSR·월 상환액 계산기 */
(function () {
  'use strict';
  var M = window.MCH;
  var $ = function (id) { return document.getElementById(id); };

  function setNum(id, v, unit) {
    var el = $(id);
    if (!el) return;
    el.dataset.value = String(Math.round(v));
    el.textContent = M.num(v) + (unit === false ? '' : '원');
  }
  function setPct(id, v) {
    var el = $(id);
    if (!el) return;
    el.dataset.value = String(Math.round(v * 10) / 10);
    el.textContent = (Math.round(v * 10) / 10).toFixed(1) + '%';
  }

  function calc() {
    var income = Math.max(0, M.numOf($('loan-income')) * 10000);
    var P = Math.max(0, M.numOf($('loan-amount')) * 10000);
    var rate = Math.max(0, M.numOf($('loan-rate'))) / 100;
    var months = Math.max(1, parseInt($('loan-term').value, 10) * 12);
    var otherMonthly = Math.max(0, M.numOf($('loan-other')) * 10000);
    var stress = Math.max(0, parseFloat($('loan-stress').value) || 0) / 100;
    var method = $('loan-method').value;

    function annualFor(principal, addRate) {
      var r = rate + addRate;
      if (method === 'principal') return M.principalPlan(principal, r, months).year1;
      return M.paymentEqual(principal, r, months) * 12;
    }
    function monthlyFor(principal, addRate) {
      var r = rate + addRate;
      if (method === 'principal') return M.principalPlan(principal, r, months).first;
      return M.paymentEqual(principal, r, months);
    }

    var pay = monthlyFor(P, 0);
    var annualDebt = annualFor(P, 0) + otherMonthly * 12;
    var annualStress = annualFor(P, stress) + otherMonthly * 12;
    var annualNoStress = annualFor(P, 0) + otherMonthly * 12;
    var dsr = income > 0 ? annualStress / income * 100 : 0;
    var dsrNoStress = income > 0 ? annualNoStress / income * 100 : 0;

    function maxLoan(ratio, addRate) {
      if (income <= 0) return 0;
      var lo = 0, hi = 5000000000;
      if (annualFor(0, addRate) + otherMonthly * 12 > income * ratio) return 0;
      for (var i = 0; i < 70; i++) {
        var mid = (lo + hi) / 2;
        if (annualFor(mid, addRate) + otherMonthly * 12 <= income * ratio) lo = mid; else hi = mid;
      }
      return Math.floor(lo / 10000) * 10000;
    }
    var limit40 = maxLoan(0.40, stress);
    var limit50 = maxLoan(0.50, stress);
    var limitNoStress = maxLoan(0.40, 0);

    /* 표시 */
    var main = $('out-dsr');
    if (!(income > 0) || !(P > 0)) {
      main.textContent = '—';
      main.dataset.value = '';
    } else {
      main.textContent = (Math.round(dsr * 10) / 10).toFixed(1);
      main.dataset.value = String(Math.round(dsr * 10) / 10);
    }
    setNum('out-pay', pay);
    setNum('out-pay-2', pay);
    setNum('out-annual', annualDebt);
    setNum('out-annual-stress', annualStress);
    setNum('out-income', income);
    setNum('out-other', otherMonthly);
    setPct('out-dsr-nostress', dsrNoStress);
    setNum('out-limit40', limit40);
    setNum('out-limit50', limit50);
    setNum('out-limit-nostress', limitNoStress);

    var badge = $('out-badge');
    if (badge) {
      if (!(income > 0) || !(P > 0)) { badge.textContent = '금액을 입력하세요'; badge.className = 'result-badge'; }
      else if (dsr <= 40) { badge.textContent = '은행권 40% 이내'; badge.className = 'result-badge'; }
      else if (dsr <= 50) { badge.textContent = '2금융권만 가능'; badge.className = 'result-badge warn'; }
      else { badge.textContent = 'DSR 초과 · 한도 조정 필요'; badge.className = 'result-badge bad'; }
    }

    /* 상환 방식 비교 (실제 금리 기준) */
    var eqPay = M.paymentEqual(P, rate, months);
    var eqInt = M.totalInterestEqual(P, rate, months);
    var pr = M.principalPlan(P, rate, months);
    setNum('cmp-eq-pay', eqPay);
    setNum('cmp-eq-year', eqPay * 12);
    setNum('cmp-eq-int', eqInt);
    setNum('cmp-eq-total', P + eqInt);
    setNum('cmp-pr-first', pr.first);
    setNum('cmp-pr-year', pr.year1);
    setNum('cmp-pr-int', pr.totalInterest);
    setNum('cmp-pr-total', P + pr.totalInterest);
    var note = $('cmp-note');
    if (note) {
      note.textContent = pr.totalInterest > 0
        ? '원금균등은 첫 달 ' + M.won(pr.first) + '에서 시작해 마지막 달 ' + M.won(pr.last) + '로 줄어듭니다. 원리금균등보다 총 이자가 ' + M.won(Math.max(0, eqInt - pr.totalInterest)) + ' 적습니다.'
        : '원금균등의 월 상환액은 첫 달 기준입니다.';
    }

    M.bars('out-bars', [
      { label: '균등 원금', value: P, text: M.won(P) },
      { label: '균등 이자', value: eqInt, text: M.won(eqInt), cls: 'a2' },
      { label: '원금균등 원금', value: P, text: M.won(P), cls: 'a3' },
      { label: '원금균등 이자', value: pr.totalInterest, text: M.won(pr.totalInterest), cls: 'a4' }
    ]);
  }

  ['loan-income', 'loan-amount', 'loan-rate', 'loan-other'].forEach(function (id) {
    $(id).addEventListener('input', calc);
  });
  ['loan-term', 'loan-method', 'loan-stress'].forEach(function (id) {
    $(id).addEventListener('change', calc);
  });
  calc();
})();
