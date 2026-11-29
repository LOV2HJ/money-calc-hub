/* 배당소득세·금융소득종합과세 계산기 */
(function () {
  'use strict';
  var M = window.MCH;
  var $ = function (id) { return document.getElementById(id); };

  /* 금융소득 2,000만 원까지는 14% 분리과세, 초과분만 다른 소득과 합산.
     산출세액이 금융소득의 14%보다 적으면 비교과세로 14%를 최소 적용. */
  function aggregateTax(F, base) {
    if (F <= 0) return { total: 0, incomeTax: 0, local: 0, excess: 0 };
    var SEP = 20000000;
    if (F <= SEP) {
      var it0 = F * 0.14, l0 = F * 0.014;
      return { total: it0 + l0, incomeTax: it0, local: l0, excess: 0 };
    }
    var excess = F - SEP;
    var inc = M.taxOnBase(base + excess) - M.taxOnBase(base);
    var incomeTax = SEP * 0.14 + inc;
    if (incomeTax < F * 0.14) incomeTax = F * 0.14;
    var local = incomeTax * 0.1;
    return { total: incomeTax + local, incomeTax: incomeTax, local: local, excess: excess };
  }
  function highIncomeTax(H) {
    if (H <= 0) return 0;
    if (H <= 20000000) return H * 0.14;
    if (H <= 300000000) return 2800000 + (H - 20000000) * 0.20;
    if (H <= 5000000000) return 58800000 + (H - 300000000) * 0.25;
    return 1233800000 + (H - 5000000000) * 0.30;
  }

  function calc() {
    var interest = Math.max(0, M.numOf($('dv-interest')) * 10000);
    var divGen = Math.max(0, M.numOf($('dv-dividend')) * 10000);
    var divHigh = Math.max(0, M.numOf($('dv-high')) * 10000);
    var otherType = $('dv-other-type').value;
    var salary = otherType === 'salary' ? Math.max(0, M.numOf($('dv-salary')) * 10000) : 0;
    var base = salary > 0 ? Math.max(0, salary - M.earnedDeduction(salary) - 1500000) : 0;
    var separate = $('dv-separate').checked && divHigh > 0;

    var finTotal = interest + divGen + divHigh;
    var withheld = finTotal * 0.154;

    var caseA = aggregateTax(finTotal, base);            // 전액 종합과세
    var aggB = aggregateTax(interest + divGen, base);    // 고배당 제외분
    var highTax = highIncomeTax(divHigh) * 1.1;          // 고배당 분리과세 (지방세 포함)
    var caseB = { total: aggB.total + highTax, incomeTax: aggB.incomeTax + highIncomeTax(divHigh), local: aggB.local + highTax - highIncomeTax(divHigh) };

    var chosen = separate ? caseB : caseA;
    var additional = chosen.total - withheld;
    var eff = finTotal > 0 ? chosen.total / finTotal * 100 : 0;

    M.out('out-total-tax', chosen.total, { raw: true });
    M.out('out-withheld', withheld);
    M.out('out-additional', additional);
    M.out('out-effective', 0, { text: M.pct(eff, 1) });
    M.out('out-fin-total', finTotal);
    M.out('out-agg-base', separate ? interest + divGen : finTotal);
    M.out('out-agg-tax', caseA.total);
    M.out('out-high-tax', divHigh > 0 ? highTax : 0);
    M.out('out-withheld-2', withheld);
    M.out('out-additional-2', additional);

    var badge = $('out-badge');
    if (badge) {
      if (finTotal <= 0) { badge.textContent = '금액을 입력하세요'; badge.className = 'result-badge'; }
      else if (separate) { badge.textContent = '고배당 분리과세'; badge.className = 'result-badge'; }
      else if (finTotal <= 20000000) { badge.textContent = '2,000만 원 이하 · 15.4%'; badge.className = 'result-badge'; }
      else { badge.textContent = '금융소득종합과세 대상'; badge.className = 'result-badge warn'; }
    }

    var body = $('cmp-body');
    if (body) {
      var rows = [
        ['금융소득 과세액(소득세)', M.won(caseA.incomeTax), M.won(caseB.incomeTax)],
        ['지방소득세', M.won(caseA.local), M.won(caseB.local)],
        ['총 세금', M.won(caseA.total), M.won(caseB.total)],
        ['원천징수 대비', (caseA.total - withheld >= 0 ? '+' : '') + M.won(caseA.total - withheld), (caseB.total - withheld >= 0 ? '+' : '') + M.won(caseB.total - withheld)]
      ];
      body.innerHTML = rows.map(function (r) {
        return '<tr><td>' + r[0] + '</td><td class="num">' + r[1] + '</td><td class="num">' + r[2] + '</td></tr>';
      }).join('');
    }

    var rec = $('out-recommend');
    if (rec) {
      if (divHigh <= 0) {
        rec.textContent = '고배당기업 배당을 입력하면 분리과세를 선택했을 때와 비교해 유리한 방식을 알려드립니다.';
      } else {
        var diff = caseA.total - caseB.total;
        if (Math.abs(diff) < 1000) {
          rec.textContent = '두 방식의 세금 차이가 거의 없습니다. 신고 편의와 건강보험료 영향을 함께 보세요.';
        } else if (diff > 0) {
          rec.textContent = '고배당 분리과세가 ' + M.won(diff) + ' 유리합니다. 다만 종합소득세 신고 때 분리과세 신청서를 내야 적용됩니다.';
        } else {
          rec.textContent = '종합과세가 ' + M.won(-diff) + ' 유리합니다. 다른 소득이 적어 누진세율이 낮기 때문입니다.';
        }
      }
    }
  }

  $('dv-other-type').addEventListener('change', function () {
    var isSalary = $('dv-other-type').value === 'salary';
    var field = $('dv-salary-field');
    if (field) field.classList.toggle('hidden', !isSalary);
    calc();
  });
  ['dv-interest', 'dv-dividend', 'dv-high', 'dv-salary'].forEach(function (id) {
    $(id).addEventListener('input', calc);
  });
  $('dv-separate').addEventListener('change', calc);
  calc();
})();
