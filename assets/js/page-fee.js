/* 전월세 중개보수 계산기 */
(function () {
  'use strict';
  var M = window.MCH;
  var $ = function (id) { return document.getElementById(id); };

  function calc() {
    var type = $('fee-type').value;
    var deposit = Math.max(0, M.numOf($('fee-deposit')) * 10000);
    var rent = type === 'jeonse' ? 0 : Math.max(0, M.numOf($('fee-rent')) * 10000);
    var term = Math.max(1, Math.floor(M.numOf($('fee-term')) || 24));
    var stay = Math.max(0, Math.floor(M.numOf($('fee-stay')) || 0));
    var vatMode = $('fee-vat').value;

    var converted = deposit + rent * 100;
    var mult = 100;
    if (rent > 0 && converted < 50000000) { converted = deposit + rent * 70; mult = 70; }

    var band = M.brokerRate(converted);
    var raw = converted * band.rate;
    var supply = Math.round(Math.min(raw, band.cap));
    var vat = 0, total = supply;
    if (vatMode === 'separate') { vat = Math.round(supply * 0.1); total = supply + vat; }
    else if (vatMode === 'included') { vat = Math.round(supply - supply / 1.1); total = supply; }

    M.out('out-total', total, { raw: true });
    M.out('out-supply', supply);
    M.out('out-vat', vat);
    M.out('out-converted', converted);
    M.out('out-raw', raw);
    M.text('out-band', band.label);
    M.text('out-rate', (band.rate * 100).toFixed(1) + '%' + (rent > 0 ? ' · ×' + mult : ''));
    M.text('out-cap', band.cap === Infinity ? '한도 없음' : (raw > band.cap ? '한도 ' + M.num(band.cap) + '원 적용' : '한도 ' + M.num(band.cap) + '원 이내'));

    var badge = $('out-badge');
    if (badge) {
      badge.textContent = vatMode === 'separate' ? '부가세 별도' : vatMode === 'included' ? '부가세 포함' : '부가세 없음';
      badge.className = 'result-badge';
    }

    /* 중도해지 안분 참고액 */
    var refund = 0;
    if (stay > 0 && stay < term) refund = Math.round(supply * (term - stay) / term);
    M.out('out-refund', refund);

    /* 갱신 진단 */
    var remaining = term - stay;
    var renew, renewText;
    if (stay <= 0) {
      renew = '거주기간 입력'; renewText = '거주기간을 입력하면 중도해지와 갱신 시점을 진단합니다.';
    } else if (stay < term) {
      renew = remaining > 6 ? '갱신요구 전' : remaining > 2 ? '행사 가능' : '행사 기간 지남';
      renewText = '계약 ' + term + '개월 중 ' + stay + '개월 거주했습니다. 잔여 ' + remaining + '개월(' + M.pct((term - stay) / term * 100, 1) + ')을 기준으로 안분한 참고 환급액은 ' + M.won(refund) + '입니다. 법적으로 중개보수는 중개 완료 시 지급되어 중도해지로 인한 반환 의무가 원칙적으로 없으므로, 계약서·확인설명서의 환급 약정이나 중개사 귀책 여부를 확인하세요.';
    } else {
      renew = '만료·갱신 확인';
      renewText = '계약기간 ' + term + '개월이 지났습니다. 임차인이 계속 거주하고 임대인이 이의 없이 보증금을 반환하지 않으면 같은 조건으로 2년 묵시적 갱신된 것으로 볼 수 있습니다(주택임대차보호법 §6). 갱신요구권은 1회, 총 거주기간은 최대 4년(2+2)입니다. 묵시적 갱신에는 새 중개가 없으므로 중개보수를 다시 내지 않습니다.';
    }
    M.text('out-renew', renew);
    var renewEl = $('out-renew-text');
    if (renewEl) renewEl.textContent = renewText;
  }

  $('fee-type').addEventListener('change', function () {
    var isJeonse = $('fee-type').value === 'jeonse';
    var field = $('fee-rent-field');
    var rent = $('fee-rent');
    if (field) field.classList.toggle('hidden', isJeonse);
    if (rent) rent.disabled = isJeonse;
    calc();
  });
  ['fee-deposit', 'fee-rent', 'fee-term', 'fee-stay'].forEach(function (id) {
    $(id).addEventListener('input', calc);
  });
  $('fee-vat').addEventListener('change', calc);
  calc();
})();
