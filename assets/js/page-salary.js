/* 2026 연봉 실수령액 계산기 */
(function () {
  'use strict';
  var M = window.MCH;
  var $ = function (id) { return document.getElementById(id); };

  function calc() {
    var annual = Math.max(0, M.numOf($('salary-annual')) * 10000);
    var mealMonthly = Math.min(Math.max(0, M.numOf($('salary-meal'))), 20) * 10000;
    var family = M.clamp(Math.floor(M.numOf($('salary-family')) || 1), 1, 11);

    if (annual <= 0) {
      ['out-net-month', 'out-net-year', 'out-ded-year', 'out-gross-month', 'out-pension', 'out-health', 'out-ltc', 'out-emp', 'out-tax', 'out-local', 'out-ins-total']
        .forEach(function (id) { M.out(id, 0); });
      M.text('out-eff-tax', '0.0%');
      M.bars('out-bars', []);
      return;
    }

    var taxable = Math.max(0, annual - mealMonthly * 12);
    var ins = M.insurance(taxable);
    var earnedDed = M.earnedDeduction(taxable);
    var basicDed = family * 1500000;
    var taxBase = Math.max(0, taxable - earnedDed - basicDed - ins.annual.total);
    var calcTax = M.taxOnBase(taxBase);
    var credit = M.earnedCredit(calcTax, taxable);
    var std = Math.min(130000, Math.max(0, calcTax - credit));
    var finalTax = Math.max(0, calcTax - credit - std);
    var localTax = finalTax * 0.1;
    var totalDed = ins.annual.total + finalTax + localTax;
    var netAnnual = annual - totalDed;

    M.out('out-net-month', netAnnual / 12, { raw: true });
    M.out('out-net-year', netAnnual);
    M.out('out-ded-year', totalDed);
    M.out('out-gross-month', annual / 12);
    M.out('out-pension', ins.monthly.pension);
    M.out('out-health', ins.monthly.health);
    M.out('out-ltc', ins.monthly.ltc);
    M.out('out-emp', ins.monthly.employ);
    M.out('out-tax', finalTax / 12);
    M.out('out-local', localTax / 12);
    M.out('out-ins-total', ins.monthly.total);
    M.text('out-eff-tax', M.pct(annual > 0 ? finalTax / annual * 100 : 0, 1));

    var p = function (v) { return M.pct(v / annual * 100, 1); };
    M.bars('out-bars', [
      { label: '실수령', value: netAnnual, text: p(netAnnual) },
      { label: '4대보험', value: ins.annual.total, text: p(ins.annual.total), cls: 'a2' },
      { label: '소득세', value: finalTax, text: p(finalTax), cls: 'a3' },
      { label: '지방세', value: localTax, text: p(localTax), cls: 'a4' }
    ]);
  }

  ['salary-annual', 'salary-meal'].forEach(function (id) {
    $(id).addEventListener('input', calc);
  });
  $('salary-family').addEventListener('change', calc);
  calc();
})();
