/* 린나이 서김해대리점 견적서 · 거래명세서 대시보드 */
(function () {
  'use strict';

  var L = window.LAYOUT || null;
  var MAX_LINES = 22;              // 13행 ~ 34행
  var FIRST_ROW = 13;

  /* 글꼴: 화면 미리보기·PDF·PNG 모두 같은 고딕 계열(Noto Sans KR)을 쓴다.
     웹글꼴을 못 받으면 윈도우 맑은 고딕 → 아이폰 Apple SD Gothic Neo 순서로 떨어진다. */
  var GOTHIC = '"Noto Sans KR","Malgun Gothic","맑은 고딕","Apple SD Gothic Neo",sans-serif';
  var FONT_MAP = { G: GOTHIC };

  /* A4 한 장(96dpi) 안에 표를 가운데 놓고 사방에 흰 여백을 둔다 */
  var PAGE_W = 794, PAGE_H = 1123;

  /* 엑셀에서는 셀마다 선이 그어져 있어도, 인쇄하면 한 칸처럼 보이는 자리들 */
  var VIRTUAL_MERGES = [
    [10, 1, 10, 3],   // A10:C10   합계금액
    [11, 1, 11, 3],   // A11:C11   (공급가액+세액)
    [12, 7, 12, 9]    // G12:I12   단가
  ];

  var $ = function (id) { return document.getElementById(id); };

  /* ------------------------------------------------ 상태 ------------------------------------------------ */
  var state = {
    doc: 'quote',
    date: todayStr(),
    to: '',
    mode: 'separate',              // 'separate' | 'included'
    items: []
  };

  var seq = 1;
  function newItem(patch) {
    var it = { id: 'i' + (seq++), name: '', qty: '1', unit: '', supply: '', tax: '', note: '', last: 'unit' };
    if (patch) for (var k in patch) it[k] = patch[k];
    return it;
  }

  /* ------------------------------------------------ 숫자 도우미 ------------------------------------------------ */
  function num(v) {
    if (v === null || v === undefined) return 0;
    var s = String(v).replace(/[^0-9.-]/g, '');
    if (s === '' || s === '-' || s === '.') return 0;
    var n = Number(s);
    return isFinite(n) ? n : 0;
  }
  function fmt(n) {
    n = Math.round(num(n));
    return n === 0 ? '0' : n.toLocaleString('ko-KR');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function splitDate(str) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || '');
    if (!m) { var t = new Date(); return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() }; }
    return { y: +m[1], m: +m[2], d: +m[3] };
  }
  function dateText(str) {
    var p = splitDate(str);
    return p.y + '년 ' + p.m + '월 ' + p.d + '일';
  }
  function dateFileTag(str) {
    var p = splitDate(str);
    return p.y + '-' + pad2(p.m) + '-' + pad2(p.d);
  }
  function dateObj(str) {
    var p = splitDate(str);
    return new Date(p.y, p.m - 1, p.d);
  }
  function excelSerial(str) {
    var p = splitDate(str);
    var utc = Date.UTC(p.y, p.m - 1, p.d);
    return Math.round((utc - Date.UTC(1899, 11, 30)) / 86400000);
  }

  /* 한글 금액 (엑셀 [DBNum4]"일금"General"원" 과 같은 표기) */
  var DIGIT = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  var UNIT4 = ['', '만', '억', '조', '경'];
  function korGroup(g) {
    var out = '';
    var steps = [['천', 1000], ['백', 100], ['십', 10]];
    for (var i = 0; i < steps.length; i++) {
      var d = Math.floor(g / steps[i][1]);
      if (d) { out += DIGIT[d] + steps[i][0]; g -= d * steps[i][1]; }
    }
    if (g) out += DIGIT[g];
    return out;
  }
  function korNumber(n) {
    n = Math.round(Math.abs(num(n)));
    if (n === 0) return '영';
    var groups = [];
    while (n > 0) { groups.push(n % 10000); n = Math.floor(n / 10000); }
    var out = '';
    for (var i = groups.length - 1; i >= 0; i--) {
      if (!groups[i]) continue;
      out += korGroup(groups[i]) + UNIT4[i];
    }
    return out;
  }
  function amountInWords(total) {
    return '일금' + korNumber(total) + '원';
  }

  /* ------------------------------------------------ 계산 ------------------------------------------------ */
  function recalcItem(it) {
    var qty = num(it.qty);
    var unit = num(it.unit);
    var supply = num(it.supply);

    if (!qty && !unit && !supply) { it.supply = ''; it.tax = ''; return; }
    var q = qty > 0 ? qty : 1;

    if (state.mode === 'included') {
      if (it.last === 'supply') {
        var totalI = Math.round(supply * 1.1);
        it.tax = totalI - supply;
        it.unit = Math.round(totalI / q);
      } else {
        var totalU = Math.round(unit * q);
        it.supply = Math.round(totalU / 1.1);
        it.tax = totalU - it.supply;
      }
    } else {
      if (it.last === 'supply') {
        it.tax = Math.round(supply * 0.1);
        it.unit = Math.round((supply + it.tax) / q);
      } else {
        it.supply = Math.round(unit * q);
        it.tax = Math.round(it.supply * 0.1);
      }
    }
  }

  function applyMode(mode) {
    state.mode = mode;
    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      if (it.last === 'supply') {
        var total = num(it.supply) + num(it.tax);
        if (mode === 'included') {
          it.supply = Math.round(total / 1.1);
          it.tax = total - it.supply;
        } else {
          it.tax = Math.round(num(it.supply) * 0.1);
        }
        var q = num(it.qty) > 0 ? num(it.qty) : 1;
        it.unit = Math.round((num(it.supply) + num(it.tax)) / q);
      } else {
        it.last = 'unit';
        recalcItem(it);
      }
    }
  }

  /* 품명 → 엑셀 A열 줄들 (괄호 내용은 다음 줄로) */
  function splitName(raw) {
    var s = String(raw || '').replace(/（/g, '(').replace(/）/g, ')').replace(/\r/g, ' ').replace(/\n+/g, ' ').trim();
    if (!s) return { main: '', tail: [] };
    var idx = s.indexOf('(');
    if (idx < 0) return { main: s, tail: [] };
    var main = s.slice(0, idx).trim();
    var rest = s.slice(idx);
    var groups = rest.match(/\([^()]*\)/g) || [];
    var after = rest.replace(/\([^()]*\)/g, '').replace(/\s+/g, ' ').trim();
    var tail = [];
    for (var i = 0; i < groups.length; i++) tail.push(groups[i].trim());
    if (after && tail.length) tail[tail.length - 1] += ' ' + after;
    else if (after) tail.push(after);
    if (!main && tail.length) main = tail.shift();
    return { main: main, tail: tail };
  }

  function buildLines() {
    var lines = [];
    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      var name = String(it.name || '').trim();
      var hasMoney = num(it.supply) > 0 || num(it.unit) > 0;
      if (!name && !hasMoney) continue;
      var parts = splitName(name);
      lines.push({
        text: parts.main,
        note: String(it.note || '').trim(),
        qty: num(it.qty) > 0 ? Math.round(num(it.qty)) : '',
        unit: num(it.unit),
        supply: num(it.supply),
        tax: num(it.tax)
      });
      for (var j = 0; j < parts.tail.length; j++) lines.push({ text: parts.tail[j], note: '', qty: '', unit: 0, supply: 0, tax: 0 });
    }
    return lines;
  }

  function computeTotals(lines) {
    var supply = 0, tax = 0;
    for (var i = 0; i < lines.length; i++) { supply += lines[i].supply || 0; tax += lines[i].tax || 0; }
    return { supply: supply, tax: tax, total: supply + tax };
  }

  /* ------------------------------------------------ 엑셀 양식 재현 ------------------------------------------------ */
  function colLetter(n) {
    var s = '';
    while (n > 0) { var r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }

  /* 셀에 들어갈 값 모음 (미리보기·이미지·PDF 공통) */
  function sheetValues() {
    var lines = buildLines();
    var totals = computeTotals(lines);
    var values = {};
    if (state.doc === 'invoice' && L.titles) values['F1'] = L.titles.invoice;   /* 제목: 원본 시트별 그대로 */
    values['A4'] = dateText(state.date);
    values['A5'] = state.to || '';
    values['D10'] = amountInWords(totals.total);
    values['K10'] = '₩' + fmt(totals.total);
    values['J35'] = fmt(totals.supply);
    values['L35'] = fmt(totals.tax);

    for (var li = 0; li < lines.length && li < MAX_LINES; li++) {
      var row = FIRST_ROW + li;
      var ln = lines[li];
      values['A' + row] = ln.text;
      if (ln.qty !== '') values['F' + row] = fmt(ln.qty);
      if (ln.unit > 0) values['G' + row] = fmt(ln.unit);
      if (ln.supply > 0) values['J' + row] = fmt(ln.supply);
      if (ln.tax > 0) values['L' + row] = fmt(ln.tax);
      if (ln.note) values['O' + row] = ln.note;
    }
    return { values: values, lines: lines, totals: totals };
  }

  /* ------------------------------------------------ 인쇄 여백선(원본 도형) ------------------------------------------------ */
  /* 원본 양식 drawing1.xml 의 자유형 1 + 직선 연결선 2 (파란 선) */
  var EMU = 9525;
  function decorData() {
    var offX = 1666875 / EMU, offY = 3971926 / EMU;
    var kx = (2903538 / EMU) / 2560638, ky = (3562350 / EMU) / 2368550;
    function P(x, y) { return [offX + x * kx, offY + y * ky]; }
    return {
      start: P(0, 330200),
      cubics: [
        [P(1272381, 165100), P(2544763, 0), P(2552700, 339725)],
        [P(2560638, 679450), P(528637, 1982788), P(47625, 2368550)]
      ],
      line: [[2581283.5 / EMU, 5162554.5 / EMU], [4543433.5 / EMU, 7439029.5 / EMU]]
    };
  }

  function buildDecorSvg(w, h) {
    var d = decorData();
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'decor');
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    var path = document.createElementNS(ns, 'path');
    var str = 'M' + d.start[0] + ' ' + d.start[1];
    for (var i = 0; i < d.cubics.length; i++) {
      var c = d.cubics[i];
      str += ' C' + c[0][0] + ' ' + c[0][1] + ' ' + c[1][0] + ' ' + c[1][1] + ' ' + c[2][0] + ' ' + c[2][1];
    }
    path.setAttribute('d', str);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', '#4F81BD');
    path.setAttribute('stroke-width', '1.3');
    path.setAttribute('stroke-linecap', 'round');
    svg.appendChild(path);
    var ln = document.createElementNS(ns, 'line');
    ln.setAttribute('x1', d.line[0][0]); ln.setAttribute('y1', d.line[0][1]);
    ln.setAttribute('x2', d.line[1][0]); ln.setAttribute('y2', d.line[1][1]);
    ln.setAttribute('stroke', '#4F81BD');
    ln.setAttribute('stroke-width', '1.3');
    ln.setAttribute('stroke-linecap', 'round');
    svg.appendChild(ln);
    return svg;
  }

  function drawDecorCanvas(ctx) {
    var d = decorData();
    ctx.save();
    ctx.strokeStyle = '#4F81BD';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(d.start[0], d.start[1]);
    for (var i = 0; i < d.cubics.length; i++) {
      var c = d.cubics[i];
      ctx.bezierCurveTo(c[0][0], c[0][1], c[1][0], c[1][1], c[2][0], c[2][1]);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(d.line[0][0], d.line[0][1]);
    ctx.lineTo(d.line[1][0], d.line[1][1]);
    ctx.stroke();
    ctx.restore();
  }

  function buildSheetEl() {
    var cols = L.cols, rowH = L.rows;
    var totalW = 0;
    for (var i = 0; i < cols.length; i++) totalW += cols[i];
    var sv = sheetValues();

    var sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.style.width = totalW + 'px';

    /* 병합 (엑셀 병합 + 한 칸처럼 보이는 자리) */
    var grid = cellGrid();
    var topLeft = grid.topLeft, covered = grid.covered;

    /* 품명 칸은 엑셀처럼 잘라내고, 제목·금액 칸은 넘칠 때 줄여서 맞춘다 */
    var CLIP = {};
    for (var cr = FIRST_ROW; cr < FIRST_ROW + MAX_LINES; cr++) CLIP['A' + cr] = 1;
    var FIT = { A1: 1, F1: 1, A4: 1, A5: 1, G6: 1, O4: 1, D10: 1, K10: 1, J35: 1, L35: 1 };
    for (var fr = FIRST_ROW; fr < FIRST_ROW + MAX_LINES; fr++) {
      FIT['F' + fr] = 1; FIT['G' + fr] = 1; FIT['J' + fr] = 1; FIT['L' + fr] = 1; FIT['O' + fr] = 1;
    }

    var lines = sv.lines;
    var totals = sv.totals;
    var values = sv.values;

    var table = document.createElement('table');
    table.className = 'sheet-table';
    var cg = document.createElement('colgroup');    for (var ci = 0; ci < cols.length; ci++) {
      var col = document.createElement('col');
      col.style.width = cols[ci] + 'px';
      cg.appendChild(col);
    }
    table.appendChild(cg);

    var tbody = document.createElement('tbody');
    for (var rr = 1; rr <= L.maxRow; rr++) {
      var tr = document.createElement('tr');
      tr.style.height = rowH[rr - 1] + 'px';
      for (var cc = 1; cc <= L.maxCol; cc++) {
        if (covered[rr + ',' + cc]) continue;
        var ref = colLetter(cc) + rr;
        var spec = L.cells[ref] || {};
        var st = spec.s || {};
        var span = topLeft[rr + ',' + cc];
        var vref = span ? grid.vm[rr + ',' + cc] : null;
        if (vref && vref !== ref) st = (L.cells[vref] || {}).s || {};

        var td = document.createElement('td');
        td.setAttribute('data-ref', ref);
        if (CLIP[ref]) td.className += ' clip';
        if (FIT[ref]) td.className += ' fit';
        if (st.h === 'center') td.className += ' al-center';
        else if (st.h === 'right') td.className += ' al-right';
        if (st.wrap) td.className += ' wrap';
        if (st.bg) td.style.background = '#' + st.bg;
        if (st.fs) td.style.fontSize = st.fs + 'px';
        if (st.ff) td.style.fontFamily = FONT_MAP[st.ff] || GOTHIC;
        if (st.b) td.style.fontWeight = '700';
        if (st.u === 2) td.style.fontWeight = '700';      /* 제목은 굵은 고딕으로 */
        if (ref === 'A1') { td.style.fontWeight = '800'; td.style.letterSpacing = '-1px'; }
        if (st.i) td.style.fontStyle = 'italic';
        if (st.c) td.style.color = '#' + st.c;
        if (st.v === 'top') td.style.verticalAlign = 'top';
        else if (st.v === 'bottom') td.style.verticalAlign = 'bottom';

        /* 테두리: 병합 셀은 바깥쪽 셀의 테두리를 쓴다 */
        var bd = {
          l: st.bdl, r: st.bdr, t: st.bdt, b: st.bdb
        };
        if (span) {
          var g2 = span.g;
          var get = function (rr2, cc2, edge) {
            var sp = L.cells[colLetter(cc2) + rr2];
            return sp && sp.s ? sp.s['bd' + edge] : undefined;
          };
          bd.l = get(g2[0], g2[1], 'l') || get(g2[2], g2[1], 'l') || bd.l;
          bd.r = get(g2[0], g2[3], 'r') || get(g2[2], g2[3], 'r') || bd.r;
          bd.t = get(g2[0], g2[1], 't') || get(g2[0], g2[3], 't') || bd.t;
          bd.b = get(g2[2], g2[1], 'b') || get(g2[2], g2[3], 'b') || bd.b;
        }
        if (bd.t) td.style.borderTop = bd.t;
        if (bd.b) td.style.borderBottom = bd.b;
        if (bd.l) td.style.borderLeft = bd.l;
        if (bd.r) td.style.borderRight = bd.r;

        if (span) {
          if (span.cs > 1) td.colSpan = span.cs;
          if (span.rs > 1) td.rowSpan = span.rs;
        }

        /* 값: 계산값 > 원본 문자(수식 아님) */
        var text = '';
        if (values[ref] !== undefined) text = values[ref];
        else if (vref && values[vref] !== undefined) text = values[vref];
        else if (typeof spec.t === 'string' && spec.t.charAt(0) !== '=') text = spec.t;
        else if (vref && L.cells[vref] && typeof L.cells[vref].t === 'string' && L.cells[vref].t.charAt(0) !== '=') text = L.cells[vref].t;

        if (text !== '') {
          var div = document.createElement('div');
          div.className = 'cv';
          var cellH = 0;
          for (var k2 = 0; k2 < (span ? span.rs : 1); k2++) cellH += rowH[rr - 1 + k2];
          div.style.height = cellH + 'px';

          if (st.vt) {
            /* 세로 쓰기(공 급 자): 글자를 위에서 아래로 고르게 쌓는다 */
            td.className += ' vt';
            var words = String(text).split(/\s+/).filter(function (x) { return x !== ''; });
            if (words.length === 1) words = words[0].split('');
            for (var wi = 0; wi < words.length; wi++) {
              var ws = document.createElement('span');
              ws.textContent = words[wi];
              div.appendChild(ws);
            }
          } else if (st.u === 2) {
            /* 제목 이중 밑줄 */
            td.className += ' dbl';
            var sp2 = document.createElement('span');
            sp2.textContent = text;
            div.appendChild(sp2);
          } else {
            if (!st.wrap) div.style.lineHeight = cellH + 'px';
            var sp = document.createElement('span');
            if (st.u) {
              /* html2canvas가 text-decoration을 잘못 그려서 밑줄은 테두리로 대신한다 */
              sp.style.display = 'inline-block';
              sp.style.lineHeight = '1.08';
              sp.style.borderBottom = '1px solid ' + (st.c ? '#' + st.c : '#000');
            }
            sp.textContent = text;
            div.appendChild(sp);
          }
          td.appendChild(div);
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    sheet.appendChild(table);

    /* 원본 양식의 파란 선(자유형·연결선) */
    sheet.appendChild(buildDecorSvg(totalW, sheetHeight()));

    /* 인장 (단독 실행본에만 내장) */
    if (window.SEAL_SRC) {
      var sumCols = 0;
      for (var s1 = 0; s1 < 14; s1++) sumCols += cols[s1];
      var sumRows = rowH[0] + rowH[1];
      var img = document.createElement('img');
      img.className = 'seal';
      img.src = window.SEAL_SRC;
      img.alt = '';
      var sealW = 356681 / 9525;
      var sealX = sumCols + 704851 / 9525;
      if (sealX + sealW > totalW) sealX = totalW - sealW;   /* 인장이 종이 밖으로 잘리지 않게 */
      img.style.left = sealX + 'px';
      img.style.top = (sumRows + 171451 / 9525) + 'px';
      img.style.width = (356681 / 9525) + 'px';
      img.style.height = (381000 / 9525) + 'px';
      sheet.appendChild(img);
    }

    return sheet;
  }

  /* 넘치는 칸은 글자를 줄여 맞춤 (제목·금액·비고칸) */
  function fitSheet(root) {
    var cells = root.querySelectorAll('td.fit .cv');
    for (var i = 0; i < cells.length; i++) {
      var cv = cells[i];
      cv.style.transform = 'none';
      cv.style.transformOrigin = '';
      var span = cv.firstElementChild;
      if (!span) continue;
      var sr = span.getBoundingClientRect();
      var cr = cv.getBoundingClientRect();
      /* 미리보기는 A4 쪽지를 화면 폭에 맞춰 줄여 놓아서, 잰 길이를 원래 크기로 되돌린다 */
      var ratio = (cv.offsetWidth ? cr.width / cv.offsetWidth : 1) || 1;
      var need = sr.width / ratio;
      var avail = cv.clientWidth - 6;
      if (avail > 0 && need > avail + 1) {
        var k = avail / need;
        /* 글자가 넘치면 브라우저가 왼쪽(오른쪽 정렬이면 오른쪽)에 붙여 그리므로 그쪽을 기준으로 줄인다 */
        var origin = 'center';
        if (Math.abs(sr.left - cr.left) <= 2 * ratio) origin = 'left';
        else if (Math.abs(sr.right - cr.right) <= 2 * ratio) origin = 'right';
        cv.style.transformOrigin = origin + ' center';
        cv.style.transform = 'scale(' + k + ')';
      }
    }
  }

  /* ------------------------------------------------ 이미지용 캔버스 렌더 (PDF·PNG) ------------------------------------------------ */
  var SEAL_IMG = null;
  function preloadFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var want = ['400 16px "Noto Sans KR"', '700 16px "Noto Sans KR"', '800 64px "Noto Sans KR"'];
    return Promise.all(want.map(function (f) {
      return document.fonts.load(f).catch(function () { return []; });
    }));
  }
  function preloadSeal() {
    if (!window.SEAL_SRC) return Promise.resolve();
    return new Promise(function (resolve) {
      var im = new Image();
      im.onload = function () { SEAL_IMG = im; resolve(); };
      im.onerror = function () { resolve(); };
      im.src = window.SEAL_SRC;
    });
  }

  function cellGrid() {
    var list = [];
    var m, v, g, q, inside;
    for (m = 0; m < L.merges.length; m++) {
      g = L.merges[m].map(Number);
      inside = false;
      for (v = 0; v < VIRTUAL_MERGES.length; v++) {
        q = VIRTUAL_MERGES[v];
        if (g[0] >= q[0] && g[1] >= q[1] && g[2] <= q[2] && g[3] <= q[3]) inside = true;
      }
      if (!inside) list.push(g);
    }
    for (v = 0; v < VIRTUAL_MERGES.length; v++) list.push(VIRTUAL_MERGES[v]);

    var topLeft = {}, covered = {}, vm = {};
    for (m = 0; m < list.length; m++) {
      g = list[m];
      topLeft[g[0] + ',' + g[1]] = { rs: g[2] - g[0] + 1, cs: g[3] - g[1] + 1, g: g };
      for (var r = g[0]; r <= g[2]; r++)
        for (var c = g[1]; c <= g[3]; c++)
          if (!(r === g[0] && c === g[1])) covered[r + ',' + c] = 1;
    }
    /* 한 칸처럼 묶은 자리 중 글자가 다른 셀(예: H12 '단가')에 있는 경우 */
    for (v = 0; v < VIRTUAL_MERGES.length; v++) {
      q = VIRTUAL_MERGES[v];
      var ref2 = null;
      for (var rr2 = q[0]; rr2 <= q[2] && !ref2; rr2++) {
        for (var cc2 = q[1]; cc2 <= q[3]; cc2++) {
          var sp2 = L.cells[colLetter(cc2) + rr2];
          if (sp2 && typeof sp2.t === 'string' && sp2.t.charAt(0) !== '=' && sp2.t !== '') { ref2 = colLetter(cc2) + rr2; break; }
        }
      }
      vm[q[0] + ',' + q[1]] = ref2;
    }
    return { topLeft: topLeft, covered: covered, vm: vm };
  }

  function borderSpec(str) {
    if (!str) return null;
    var m = /^(\d+(?:\.\d+)?)px\s+(\S+)\s+(#?\w+)$/.exec(str);
    if (!m) return null;
    return { w: parseFloat(m[1]), color: m[3] };
  }

  function wrapLines(ctx, text, maxW, allowWrap) {
    if (!allowWrap) return [text];
    var out = [];
    var para = String(text).split('\n');
    for (var p = 0; p < para.length; p++) {
      var words = para[p].split(' ');
      var cur = '';
      for (var i = 0; i < words.length; i++) {
        var t = cur ? cur + ' ' + words[i] : words[i];
        if (ctx.measureText(t).width <= maxW || !cur) {
          /* 단어가 혼자서도 안 들어가면 글자 단위로 쪼갠다 */
          if (ctx.measureText(t).width > maxW && !cur) {
            var chunk = '';
            for (var k = 0; k < t.length; k++) {
              if (ctx.measureText(chunk + t[k]).width > maxW && chunk) { out.push(chunk); chunk = t[k]; }
              else chunk += t[k];
            }
            cur = chunk;
          } else cur = t;
        } else {
          out.push(cur);
          cur = words[i];
        }
      }
      out.push(cur);
    }
    return out;
  }

  function renderSheetCanvas(scale) {
    var cols = L.cols, rowH = L.rows;
    var W = 0, H = 0, i, j;
    var xE = [0], yE = [0];
    for (i = 0; i < cols.length; i++) { W += cols[i]; xE.push(W); }
    for (i = 0; i < rowH.length; i++) { H += rowH[i]; yE.push(H); }

    var canvas = document.createElement('canvas');
    canvas.width = Math.round(PAGE_W * scale);
    canvas.height = Math.round(PAGE_H * scale);
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    /* A4 한 장 안에 표를 가운데 놓고 사방에 흰 여백을 둔다 */
    ctx.translate((PAGE_W - W) / 2, (PAGE_H - H) / 2);

    var grid = cellGrid();
    var sv = sheetValues();
    var CLIP = {};
    for (i = FIRST_ROW; i < FIRST_ROW + MAX_LINES; i++) CLIP['A' + i] = 1;
    var FIT = { A1: 1, F1: 1, A4: 1, A5: 1, G6: 1, O4: 1, D10: 1, K10: 1, J35: 1, L35: 1 };
    for (i = FIRST_ROW; i < FIRST_ROW + MAX_LINES; i++) FIT['O' + i] = 1;

    var cells = [];
    for (var r = 1; r <= L.maxRow; r++) {
      for (var c = 1; c <= L.maxCol; c++) {
        if (grid.covered[r + ',' + c]) continue;
        var ref = colLetter(c) + r;
        var spec = L.cells[ref] || {};
        var st = spec.s || {};
        var span = grid.topLeft[r + ',' + c];
        var vref = span ? grid.vm[r + ',' + c] : null;
        if (vref && vref !== ref) st = (L.cells[vref] || {}).s || {};
        var cs = span ? span.cs : 1, rs = span ? span.rs : 1;
        var rect = { x: xE[c - 1], y: yE[r - 1], w: xE[c - 1 + cs] - xE[c - 1], h: yE[r - 1 + rs] - yE[r - 1] };
        var text = '';
        if (sv.values[ref] !== undefined) text = sv.values[ref];
        else if (vref && sv.values[vref] !== undefined) text = sv.values[vref];
        else if (typeof spec.t === 'string' && spec.t.charAt(0) !== '=') text = spec.t;
        else if (vref && L.cells[vref] && typeof L.cells[vref].t === 'string' && L.cells[vref].t.charAt(0) !== '=') text = L.cells[vref].t;
        cells.push({ ref: ref, st: st, span: span, rect: rect, text: text });
      }
    }

    /* 1) 배경 */
    for (i = 0; i < cells.length; i++) {
      var cell = cells[i];
      if (cell.st.bg) { ctx.fillStyle = '#' + cell.st.bg; ctx.fillRect(cell.rect.x, cell.rect.y, cell.rect.w, cell.rect.h); }
    }

    /* 2) 테두리 (가는 선 먼저, 굵은 선 나중에) */
    var edges = [];
    for (i = 0; i < cells.length; i++) {
      var cl = cells[i], g = cl.rect;
      var bd = { l: cl.st.bdl, r: cl.st.bdr, t: cl.st.bdt, b: cl.st.bdb };
      if (cl.span) {
        var gg = cl.span.g;
        var getB = function (rr2, cc2, edge) {
          var sp2 = L.cells[colLetter(cc2) + rr2];
          return sp2 && sp2.s ? sp2.s['bd' + edge] : undefined;
        };
        bd.l = getB(gg[0], gg[1], 'l') || getB(gg[2], gg[1], 'l') || bd.l;
        bd.r = getB(gg[0], gg[3], 'r') || getB(gg[2], gg[3], 'r') || bd.r;
        bd.t = getB(gg[0], gg[1], 't') || getB(gg[0], gg[3], 't') || bd.t;
        bd.b = getB(gg[2], gg[1], 'b') || getB(gg[2], gg[3], 'b') || bd.b;
      }
      var E = [['t', bd.t], ['b', bd.b], ['l', bd.l], ['r', bd.r]];
      for (j = 0; j < E.length; j++) {
        var sp2 = borderSpec(E[j][1]);
        if (!sp2) continue;
        var o = { color: sp2.color, w: sp2.w, x: 0, y: 0, ww: 0, hh: 0 };
        if (E[j][0] === 't') { o.x = g.x; o.y = g.y; o.ww = g.w; o.hh = sp2.w; }
        else if (E[j][0] === 'b') { o.x = g.x; o.y = g.y + g.h - sp2.w; o.ww = g.w; o.hh = sp2.w; }
        else if (E[j][0] === 'l') { o.x = g.x; o.y = g.y; o.ww = sp2.w; o.hh = g.h; }
        else { o.x = g.x + g.w - sp2.w; o.y = g.y; o.ww = sp2.w; o.hh = g.h; }
        edges.push(o);
      }
    }
    edges.sort(function (a, b) { return a.w - b.w; });
    for (i = 0; i < edges.length; i++) {
      var e = edges[i];
      ctx.fillStyle = e.color;
      ctx.fillRect(e.x, e.y, e.ww, e.hh);
    }

    /* 3) 글자 */
    var hasText = function (rf) {
      if (sv.values[rf] !== undefined && String(sv.values[rf]).trim() !== '') return true;
      var sp3 = L.cells[rf] || {};
      return typeof sp3.t === 'string' && sp3.t.charAt(0) !== '=' && sp3.t.trim() !== '';
    };
    for (i = 0; i < cells.length; i++) {
      var cc = cells[i];
      if (!cc.text) continue;
      var s = cc.st, R = cc.rect;
      var fs = s.fs || 14.67;
      var fam = FONT_MAP[s.ff] || GOTHIC;
      ctx.fillStyle = s.c ? '#' + s.c : '#000000';
      var weight = ((cc.ref === 'A1') ? '800 ' : ((s.b || s.u === 2) ? '700 ' : '')) + (s.i ? 'italic ' : '');
      ctx.font = weight + fs.toFixed(2) + 'px ' + fam;
      var pad = 2;
      var maxW = R.w - pad * 2;
      var isWrap = !!s.wrap;
      if (!isWrap && FIT[cc.ref] && ctx.measureText(cc.text).width > maxW) {
        var k = (maxW - 4) / ctx.measureText(cc.text).width;
        fs = fs * k;
        ctx.font = weight + fs.toFixed(2) + 'px ' + fam;
      }

      /* 세로 쓰기(공 급 자): 글자를 위에서 아래로 고르게 쌓는다 */
      if (s.vt) {
        var wt = String(cc.text).split(/\s+/).filter(function (x) { return x !== ''; });
        if (wt.length === 1) wt = wt[0].split('');
        var chH = fs * 0.8;
        var span2 = Math.max(0, R.h - 4 - chH);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (j = 0; j < wt.length; j++) {
          var vy = wt.length === 1 ? R.y + R.h / 2 : R.y + 2 + chH / 2 + (span2 * j) / (wt.length - 1);
          ctx.fillText(wt[j], R.x + R.w / 2, vy);
        }
        continue;
      }

      /* 엑셀처럼: 옆 칸에 글이 있으면 그 경계에서 잘리고, 비어 있으면 넘쳐 보인다 */
      var cIdx = 0, rIdx = 0;
      var mm = /^([A-Z]+)(\d+)$/.exec(cc.ref);
      for (j = 0; j < mm[1].length; j++) cIdx = cIdx * 26 + (mm[1].charCodeAt(j) - 64);
      rIdx = +mm[2];
      var cs2 = cc.span ? cc.span.cs : 1;
      var rs2 = cc.span ? cc.span.rs : 1;
      var clipL = !!CLIP[cc.ref], clipR = !!CLIP[cc.ref];
      if (!clipR) {
        if (cIdx + cs2 <= L.maxCol && grid.covered[rIdx + ',' + (cIdx + cs2)]) clipR = true;
        else if (cIdx + cs2 <= L.maxCol && hasText(colLetter(cIdx + cs2) + rIdx)) clipR = true;
      }
      if (!clipL) {
        if (cIdx > 1 && grid.covered[rIdx + ',' + (cIdx - 1)]) clipL = true;
        else if (cIdx > 1 && hasText(colLetter(cIdx - 1) + rIdx)) clipL = true;
      }
      if (clipL || clipR) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(clipL ? R.x : R.x - 400, R.y, (clipL ? 0 : 400) + R.w + (clipR ? 0 : 400), R.h);
        ctx.clip();
      }

      var lines = wrapLines(ctx, cc.text, maxW, isWrap);
      var lh = fs * (isWrap ? 1.2 : 1.25);
      var blockH = lines.length * lh;
      var y0 = R.y + (R.h - blockH) / 2 + lh / 2;
      ctx.textBaseline = 'middle';
      for (j = 0; j < lines.length; j++) {
        var tx, al;
        if (s.h === 'center') { al = 'center'; tx = R.x + R.w / 2; }
        else if (s.h === 'right') { al = 'right'; tx = R.x + R.w - pad; }
        else { al = 'left'; tx = R.x + pad; }
        /* 가운데 정렬이 칸 밖으로 넘치면 왼쪽부터 보이게 (엑셀과 같은 모양) */
        if (al === 'center') {
          var twc = ctx.measureText(lines[j]).width;
          if (tx - twc / 2 < R.x + pad) { al = 'left'; tx = R.x + pad; }
        }
        ctx.textAlign = al;
        ctx.fillText(lines[j], tx, y0 + j * lh);
        if (s.u) {
          var tw = ctx.measureText(lines[j]).width;
          var ux = al === 'center' ? tx - tw / 2 : (al === 'right' ? tx - tw : tx);
          var ub = y0 + j * lh + fs * 0.36;
          var th = Math.max(1.1, fs * 0.028);
          if (s.u === 2) {
            /* 제목 이중 밑줄 */
            ctx.fillRect(ux, ub + fs * 0.13, tw, th);
            ctx.fillRect(ux, ub + fs * 0.13 + th + fs * 0.05, tw, th);
          } else {
            ctx.fillRect(ux, ub + fs * 0.06, tw, th);
          }
        }
      }
      if (clipL || clipR) ctx.restore();
    }

    /* 3-1) 원본 양식의 파란 선 */
    drawDecorCanvas(ctx);

    /* 4) 인장 */
    if (SEAL_IMG && window.SEAL_SRC) {
      var sumCols = 0;
      for (i = 0; i < 14; i++) sumCols += cols[i];
      var sw = 356681 / 9525, sh = 381000 / 9525;
      var sx = sumCols + 704851 / 9525;
      if (sx + sw > W) sx = W - sw;
      var sy = rowH[0] + rowH[1] + 171451 / 9525;
      ctx.drawImage(SEAL_IMG, sx, sy, sw, sh);
    }

    return canvas;
  }

  /* ------------------------------------------------ 입력 UI ------------------------------------------------ */  function itemNote(it) {
    var parts = splitName(it.name);
    if (!parts.tail.length) {
      if (!String(it.name || '').trim()) return '';
      return '';
    }
    var out = '<b>괄호 내용은 다음 줄로</b> → ';
    var names = [];
    if (parts.main) names.push('「' + esc(parts.main) + '」');
    for (var i = 0; i < parts.tail.length; i++) names.push('「' + esc(parts.tail[i]) + '」');
    out += names.join(' / ') + ' <span class="tag">' + (parts.tail.length + 1) + '줄</span>';
    return out;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function itemEl(it, idx) {
    var box = document.createElement('div');
    box.className = 'item';
    box.setAttribute('data-id', it.id);
    box.innerHTML =
      '<div class="item-top">' +
        '<span class="idx">' + idx + '</span>' +
        '<input type="text" data-f="name" placeholder="품명  예) 보일러 설치 (배관 포함)" autocomplete="off" value="' + esc(it.name) + '">' +
        '<button class="del" type="button" data-act="del" aria-label="이 줄 삭제">✕</button>' +
      '</div>' +
      '<div class="item-grid">' +
        '<div class="cell-f"><label><span>수량</span><input type="text" inputmode="numeric" data-f="qty" value="' + esc(it.qty) + '"></label></div>' +
        '<div class="cell-f"><label><span>단가</span><input type="text" inputmode="numeric" data-f="unit" value="' + esc(it.unit === '' ? '' : fmt(it.unit)) + '"></label></div>' +
        '<div class="cell-f"><label><span>공급가액</span><input type="text" inputmode="numeric" data-f="supply" value="' + esc(it.supply === '' ? '' : fmt(it.supply)) + '"></label></div>' +
        '<div class="cell-f ro"><label><span>세액</span><input type="text" data-f="tax" tabindex="-1" readonly value="' + esc(it.tax === '' ? '' : fmt(it.tax)) + '"></label></div>' +
      '</div>' +
      '<div class="item-note-row"><label><span>비고</span><input type="text" data-f="note" placeholder="예) 세액포함 · 설치비 별도" autocomplete="off" value="' + esc(it.note || '') + '"></label></div>' +
      '<div class="item-note"></div>';
    var note = box.querySelector('.item-note');
    note.innerHTML = itemNote(it);
    note.style.display = note.innerHTML ? 'block' : 'none';
    return box;
  }

  function renderItems() {
    var list = $('itemList');
    list.innerHTML = '';
    if (!state.items.length) state.items.push(newItem());
    for (var i = 0; i < state.items.length; i++) list.appendChild(itemEl(state.items[i], i + 1));
    refreshSummary();
  }

  function itemById(id) {
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i];
    return null;
  }

  function syncItemFields(id, skipEl) {
    var it = itemById(id);
    if (!it) return;
    var box = document.querySelector('.item[data-id="' + id + '"]');
    if (!box) return;
    var fields = box.querySelectorAll('input[data-f]');
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el === skipEl) continue;
      var f = el.getAttribute('data-f');
      var v = it[f];
      var shown = (v === '' || v === null || v === undefined) ? '' : ((f === 'name' || f === 'note') ? v : fmt(v));
      if (el.value !== shown) el.value = shown;
    }
    var note = box.querySelector('.item-note');
    if (note) { note.innerHTML = itemNote(it); note.style.display = note.innerHTML ? 'block' : 'none'; }
  }

  function refreshSummary() {
    var lines = buildLines();
    var t = computeTotals(lines);
    $('grandTotal').innerHTML = fmt(t.total) + '<em>원</em>';
    $('sumDetail').textContent = '공급가액 ' + fmt(t.supply) + ' + 세액 ' + fmt(t.tax);
    var counter = $('counter');
    counter.textContent = lines.length + '줄 / ' + MAX_LINES + '줄';
    var over = lines.length > MAX_LINES;
    counter.className = 'counter' + (over ? ' over' : '');
    var warn = $('overWarn');
    if (over) {
      warn.innerHTML = '품명이 <b>' + MAX_LINES + '줄</b>을 넘었습니다(지금 ' + lines.length + '줄). ' +
        '엑셀 양식은 13~34행까지만 쓸 수 있어 <b>' + (lines.length - MAX_LINES) + '줄이 빠집니다</b>. ' +
        '괄호 줄을 줄이거나 품명을 합쳐 주세요. (넘는 동안에는 미리보기·저장이 잠깁니다)';
      warn.className = 'warn show';
    } else {
      warn.className = 'warn';
      warn.innerHTML = '';
    }
    var dis = over;
    ['previewBtn', 'pdfBtn', 'pngBtn', 'xlsxBtn'].forEach(function (id) { $(id).disabled = dis; });
  }

  function bindItemList() {
    var list = $('itemList');

    list.addEventListener('input', function (e) {
      var el = e.target;
      if (!el || !el.getAttribute) return;
      var box = el.closest ? el.closest('.item') : null;
      if (!box) return;
      var it = itemById(box.getAttribute('data-id'));
      if (!it) return;
      var f = el.getAttribute('data-f');

      if (f === 'name') {
        it.name = el.value;
        var note = box.querySelector('.item-note');
        if (note) { note.innerHTML = itemNote(it); note.style.display = note.innerHTML ? 'block' : 'none'; }
        refreshSummary();
        save();
        return;
      }

      if (f === 'note') {
        it.note = el.value;
        save();
        return;
      }

      if (f === 'qty' || f === 'unit' || f === 'supply') {
        var raw = el.value.replace(/[^0-9]/g, '');
        el.value = raw;
        it[f] = raw;
        it.last = f;
        recalcItem(it);
        syncItemFields(it.id, el);
        refreshSummary();
        save();
      }
    });

    list.addEventListener('focusout', function (e) {
      var el = e.target;
      if (!el || !el.getAttribute) return;
      var f = el.getAttribute('data-f');
      if (f === 'qty' || f === 'unit' || f === 'supply') {
        var box = el.closest ? el.closest('.item') : null;
        if (!box) return;
        var it = itemById(box.getAttribute('data-id'));
        if (!it) return;
        if (el.value !== '' && fmt(it[f]) !== el.value) el.value = fmt(it[f]);
      }
    });

    list.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-act="del"]') : null;
      if (!btn) return;
      var box = btn.closest('.item');
      var id = box.getAttribute('data-id');
      state.items = state.items.filter(function (x) { return x.id !== id; });
      if (!state.items.length) state.items.push(newItem());
      renderItems();
      save();
    });
  }

  /* ------------------------------------------------ 저장/복원 ------------------------------------------------ */
  var LS_KEY = 'rinnai-quote-v1';
  var saveTimer = null;
  function save() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify({
          doc: state.doc, to: state.to, mode: state.mode, items: state.items
        }));
      } catch (err) { /* 저장 공간이 없거나 시크릿 모드 */ }
    }, 250);
  }
  function restore() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return false;
      var o = JSON.parse(raw);
      if (!o) return false;
      state.doc = o.doc === 'invoice' ? 'invoice' : 'quote';
      state.to = typeof o.to === 'string' ? o.to : '';
      state.mode = o.mode === 'included' ? 'included' : 'separate';
      if (Array.isArray(o.items) && o.items.length) {
        var items = [];
        o.items.forEach(function (x) {
          if (!x) return;
          var it = newItem({ name: x.name || '', qty: x.qty === '' ? '' : String(x.qty === undefined ? '1' : x.qty) });
          it.unit = x.unit === '' ? '' : String(x.unit || '');
          it.supply = x.supply === '' ? '' : String(x.supply || '');
          it.tax = x.tax === '' ? '' : String(x.tax || '');
          it.note = typeof x.note === 'string' ? x.note : '';
          it.last = x.last || 'unit';
          items.push(it);
        });
        if (items.length) state.items = items;
      }
      return true;
    } catch (err) { return false; }
  }

  /* ------------------------------------------------ 세액 방식 토글 ------------------------------------------------ */
  function paintMode() {
    $('ckIncluded').className = 'check' + (state.mode === 'included' ? ' on' : '');
    $('ckSeparate').className = 'check' + (state.mode === 'separate' ? ' on' : '');
    $('taxIncluded').checked = state.mode === 'included';
    $('taxSeparate').checked = state.mode === 'separate';
  }
  function setMode(mode, silent) {
    if (state.mode === mode) { paintMode(); return; }
    applyMode(mode);
    paintMode();
    if (!silent) { renderItems(); save(); }
  }

  /* ------------------------------------------------ 미리보기 ------------------------------------------------ */
  var zoomed = false;

  function sheetHeight() {
    var h = 0;
    for (var j = 0; j < L.rows.length; j++) h += L.rows[j];
    return h;
  }

  function openPreview() {
    if ($('previewBtn').disabled) return;
    var box = $('zoomBox');
    box.innerHTML = '';
    /* A4 한 장(흰 여백 포함) 위에 표를 올린다 */
    var page = document.createElement('div');
    page.className = 'sheet-page';
    page.appendChild(buildSheetEl());
    box.appendChild(page);
    zoomed = false;
    $('zoomBtn').textContent = '⤢ 크게';
    $('modalTitle').textContent = (state.doc === 'quote' ? '견적서' : '거래명세서') + ' 미리보기';
    $('modalSub').textContent = dateText(state.date) + (state.to ? ' · ' + state.to : '');
    $('modal').classList.add('open');
    document.body.style.overflow = 'hidden';
    applyZoom();
    fitSheet(box);
    /* 웹글꼴이 늦게 도착하면 글자 폭이 달라지니, 도착한 뒤 한 번 더 맞춘다 */
    preloadFonts().then(function () { if ($('modal').classList.contains('open')) fitSheet(box); });
  }
  function closePreview() {
    $('modal').classList.remove('open');
    document.body.style.overflow = '';
  }
  function applyZoom() {
    var body = $('modalBody');
    var avail = Math.max(240, body.clientWidth - 24);
    var k = zoomed ? 1 : Math.min(1, avail / PAGE_W);
    var box = $('zoomBox');
    box.style.width = (PAGE_W * k) + 'px';
    box.style.height = (PAGE_H * k) + 'px';
    var page = box.firstElementChild;
    if (page) {
      page.style.transformOrigin = 'top left';
      page.style.transform = 'scale(' + k + ')';
    }
  }

  /* ------------------------------------------------ 캡처 공통 ------------------------------------------------ */
  /* 화면 미리보기는 DOM으로, PDF·PNG는 같은 레이아웃 데이터로 캔버스에 직접 그린다
     (html2canvas는 표 칸의 세로 정렬과 큰 글자를 잘못 그려서 직접 렌더) */
  function captureSheet() {
    return Promise.all([preloadSeal(), preloadFonts()]).then(function () {
      return renderSheetCanvas(3);
    });
  }

  function fileBase() {
    var name = (state.to || '').trim().replace(/[\\/:*?"<>|\s]+/g, '_');
    var docName = state.doc === 'quote' ? '견적서' : '거래명세서';
    return (name ? name + '_' : '') + docName + '_' + dateFileTag(state.date);
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 8000);
  }

  /* ------------------------------------------------ PDF ------------------------------------------------ */
  function makePdf(canvas) {
    if (!window.jspdf || !window.jspdf.jsPDF) throw new Error('PDF 도구(jsPDF)를 불러오지 못했습니다.');
    var jsPDF = window.jspdf.jsPDF;
    var pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    /* 캔버스가 이미 A4 비율(794×1123)과 흰 여백을 갖고 있어서 종이 전체에 그대로 앉힌다 */
    var img = canvas.toDataURL('image/jpeg', 0.94);
    pdf.addImage(img, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    return pdf;
  }

  function savePdf() {
    busy(true, 'PDF를 만드는 중…');
    captureSheet().then(function (canvas) {
      var pdf = makePdf(canvas);
      pdf.save(fileBase() + '.pdf');
      busy(false);
      toast('PDF를 저장했습니다. (' + fileBase() + '.pdf)');
    }).catch(function (err) {
      busy(false);
      toast('PDF 저장 실패: ' + err.message);
    });
  }

  /* ------------------------------------------------ PNG ------------------------------------------------ */
  function savePng() {
    busy(true, '이미지를 만드는 중…');
    captureSheet().then(function (canvas) {
      canvas.toBlob(function (blob) {
        busy(false);
        if (!blob) { toast('이미지 변환에 실패했습니다.'); return; }
        if (isIOS()) { showImageSave(canvas.toDataURL('image/png')); return; }
        downloadBlob(blob, fileBase() + '.png');
        toast('이미지를 저장했습니다.');
      }, 'image/png');
    }).catch(function (err) {
      busy(false);
      toast('이미지 저장 실패: ' + err.message);
    });
  }

  function showImageSave(dataUrl) {
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:95;background:rgba(20,18,16,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;gap:12px;';
    var img = document.createElement('img');
    img.src = dataUrl;
    img.style.cssText = 'max-width:100%;max-height:74vh;box-shadow:0 10px 40px rgba(0,0,0,.5);background:#fff;border-radius:6px;';
    var tip = document.createElement('div');
    tip.textContent = '이미지를 길게 누르면 「사진에 저장」이 나옵니다.';
    tip.style.cssText = 'color:#fff;font-size:13.5px;font-weight:600;text-align:center;line-height:1.5;';
    var btn = document.createElement('button');
    btn.textContent = '닫기';
    btn.style.cssText = 'height:44px;padding:0 22px;border-radius:12px;border:0;background:#fff;color:#222;font-weight:800;font-size:14px;';
    btn.onclick = function () { wrap.remove(); };
    wrap.appendChild(img); wrap.appendChild(tip); wrap.appendChild(btn);
    document.body.appendChild(wrap);
  }

  /* ------------------------------------------------ XLSX ------------------------------------------------ */
  var tplCache = null;
  function b64ToBytes(b64) {
    var bin = atob(b64.replace(/\s/g, ''));
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function getTemplateBytes() {
    if (tplCache) return Promise.resolve(tplCache);
    if (window.TEMPLATE_B64) {
      tplCache = b64ToBytes(window.TEMPLATE_B64);
      return Promise.resolve(tplCache);
    }
    return fetch('template.xlsx', { cache: 'force-cache' }).then(function (res) {
      if (!res.ok) throw new Error('양식 파일(template.xlsx)을 불러오지 못했습니다. (' + res.status + ')');
      return res.arrayBuffer();
    }).then(function (buf) {
      tplCache = new Uint8Array(buf);
      return tplCache;
    });
  }

  function xmlEsc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function setCell(xml, ref, kind, val) {
    var re = new RegExp('<c r="' + ref + '"([^>]*?)(/>|>([\\s\\S]*?)</c>)');
    if (!re.test(xml)) return xml;
    return xml.replace(re, function (m, attrs, tail, inner) {
      var a = attrs.replace(/\st="[^"]*"/g, '').replace(/\/\s*$/, '');
      if (kind === 's') {
        return '<c r="' + ref + '"' + a + ' t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(val) + '</t></is></c>';
      }
      if (kind === 'blank') {
        return '<c r="' + ref + '"' + a + '/>';
      }
      var f = '';
      if (inner) { var fm = inner.match(/<f>([\s\S]*?)<\/f>/); if (fm) f = '<f>' + fm[1] + '</f>'; }
      return '<c r="' + ref + '"' + a + '>' + f + '<v>' + val + '</v></c>';
    });
  }

  function setTabSelected(xml, on) {
    return xml.replace(/<sheetView\b([^>]*)>/, function (m, attrs) {
      var a = attrs.replace(/\stabSelected="[^"]*"/g, '');
      if (on) a = a + ' tabSelected="1"';
      return '<sheetView' + a + '>';
    });
  }

  function buildXlsxBlob() {
    return getTemplateBytes().then(function (bytes) {
      return JSZip.loadAsync(bytes);
    }).then(function (zip) {
      var sheetPath = state.doc === 'quote' ? 'xl/worksheets/sheet1.xml' : 'xl/worksheets/sheet2.xml';
      return zip.file(sheetPath).async('string').then(function (xml) {
        var lines = buildLines();
        var t = computeTotals(lines);

        xml = setCell(xml, 'A4', 'n', excelSerial(state.date));
        xml = setCell(xml, 'A5', state.to ? 's' : 'blank', state.to || '');

        for (var i = 0; i < MAX_LINES; i++) {
          var row = FIRST_ROW + i;
          var ln = lines[i];
          if (!ln) {
            xml = setCell(xml, 'A' + row, 'blank', '');
            xml = setCell(xml, 'F' + row, 'blank', '');
            xml = setCell(xml, 'G' + row, 'blank', '');
            xml = setCell(xml, 'J' + row, 'blank', '');
            xml = setCell(xml, 'L' + row, 'blank', '');
            xml = setCell(xml, 'O' + row, 'blank', '');
            continue;
          }
          xml = setCell(xml, 'A' + row, ln.text ? 's' : 'blank', ln.text || '');
          xml = setCell(xml, 'F' + row, ln.qty !== '' ? 'n' : 'blank', ln.qty === '' ? '' : ln.qty);
          xml = setCell(xml, 'G' + row, ln.unit > 0 ? 'n' : 'blank', ln.unit > 0 ? ln.unit : '');
          xml = setCell(xml, 'J' + row, ln.supply > 0 ? 'n' : 'blank', ln.supply > 0 ? ln.supply : '');
          xml = setCell(xml, 'L' + row, ln.tax > 0 ? 'n' : 'blank', ln.tax > 0 ? ln.tax : '');
          xml = setCell(xml, 'O' + row, ln.note ? 's' : 'blank', ln.note || '');
        }

        xml = setCell(xml, 'J35', 'n', t.supply);
        xml = setCell(xml, 'L35', 'n', t.tax);
        xml = setCell(xml, 'K10', 'n', t.total);

        zip.file(sheetPath, xml);

        var otherPath = state.doc === 'quote' ? 'xl/worksheets/sheet2.xml' : 'xl/worksheets/sheet1.xml';
        return zip.file(otherPath).async('string').then(function (otherXml) {
          zip.file(sheetPath, setTabSelected(xml, true));
          zip.file(otherPath, setTabSelected(otherXml, false));

          return zip.file('xl/workbook.xml').async('string').then(function (wb) {
          wb = wb.replace(/<calcPr([^>]*?)\/>/, function (m, a) {
            return a.indexOf('fullCalcOnLoad') >= 0 ? m : '<calcPr' + a + ' fullCalcOnLoad="1"/>';
          });
          wb = wb.replace(/activeTab="\d+"/, 'activeTab="' + (state.doc === 'quote' ? 0 : 1) + '"');
          zip.file('xl/workbook.xml', wb);

          /* 오래된 계산 체인은 지운다 */
          if (zip.file('xl/calcChain.xml')) {
            zip.remove('xl/calcChain.xml');
            return zip.file('xl/_rels/workbook.xml.rels').async('string').then(function (rels) {
              zip.file('xl/_rels/workbook.xml.rels', rels.replace(/<Relationship[^>]*calcChain[^>]*\/>/g, ''));
              return zip.file('[Content_Types].xml').async('string').then(function (ct) {
                zip.file('[Content_Types].xml', ct.replace(/<Override[^>]*calcChain[^>]*\/>/g, ''));
                return finish(zip);
              });
            });
          }
          return finish(zip);
        });
        });
      });
    });
  }
  function finish(zip) {
    return zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });
  }

  function saveXlsx() {
    busy(true, '엑셀 파일을 만드는 중…');
    buildXlsxBlob().then(function (blob) {
      busy(false);
      downloadBlob(blob, fileBase() + '.xlsx');
      toast('엑셀 파일을 저장했습니다. 원본 양식(로고·도장·서식) 그대로입니다.');
    }).catch(function (err) {
      busy(false);
      toast('엑셀 저장 실패: ' + (err && err.message ? err.message : err));
    });
  }

  /* ------------------------------------------------ 잡동사니 ------------------------------------------------ */
  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 3800);
  }
  function busy(on, text) {
    $('busy').classList.toggle('on', !!on);
    if (text) $('busyText').textContent = text;
  }

  function setDoc(doc) {
    state.doc = doc;
    var btns = document.querySelectorAll('.seg-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-doc') === doc;
      btns[i].className = 'seg-btn' + (on ? ' active' : '');
      btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    save();
  }

  /* ------------------------------------------------ 시작 ------------------------------------------------ */
  function init() {
    if (!L) {
      document.body.innerHTML = '<p style="padding:40px;font-family:sans-serif">양식 정보(layout.js)를 불러오지 못했습니다.</p>';
      return;
    }
    var restored = restore();

    preloadFonts();                    /* 미리보기·PDF·PNG가 웹글꼴로 그려지도록 미리 받아 둔다 */

    $('dateInput').value = state.date;
    $('toInput').value = state.to;
    if (!state.items.length) state.items.push(newItem());
    /* 복원된 값이 없으면 계산을 한 번 정리 */
    if (restored) {
      for (var i = 0; i < state.items.length; i++) {
        if (state.items[i].supply !== '' || state.items[i].unit !== '') recalcItem(state.items[i]);
      }
    }
    setDoc(state.doc);
    paintMode();
    renderItems();
    bindItemList();

    $('dateInput').addEventListener('input', function () {
      state.date = this.value || todayStr();
      save();
    });
    $('toInput').addEventListener('input', function () {
      state.to = this.value;
      save();
    });

    document.querySelectorAll('.seg-btn').forEach(function (b) {
      b.addEventListener('click', function () { setDoc(b.getAttribute('data-doc')); });
    });

    $('taxIncluded').addEventListener('change', function () {
      if (this.checked) setMode('included');
      else { this.checked = true; }   /* 둘 다 꺼지지 않게 */
    });
    $('taxSeparate').addEventListener('change', function () {
      if (this.checked) setMode('separate');
      else { this.checked = true; }
    });
    $('ckIncluded').addEventListener('click', function (e) {
      if (e.target.tagName !== 'INPUT') { setMode('included'); }
    });
    $('ckSeparate').addEventListener('click', function (e) {
      if (e.target.tagName !== 'INPUT') { setMode('separate'); }
    });

    $('addBtn').addEventListener('click', function () {
      state.items.push(newItem());
      renderItems();
      save();
      var boxes = document.querySelectorAll('.item');
      var last = boxes[boxes.length - 1];
      if (last) { var inp = last.querySelector('input[data-f="name"]'); if (inp) inp.focus(); }
    });

    $('resetBtn').addEventListener('click', function () {
      if (!confirm('입력한 품명·수신자를 모두 지울까요?')) return;
      state.to = '';
      state.items = [newItem()];
      state.date = todayStr();
      $('dateInput').value = state.date;
      $('toInput').value = '';
      renderItems();
      save();
      toast('입력 내용을 지웠습니다.');
    });

    $('previewBtn').addEventListener('click', openPreview);
    $('closeBtn').addEventListener('click', closePreview);
    $('zoomBtn').addEventListener('click', function () {
      zoomed = !zoomed;
      this.textContent = zoomed ? '⤢ 맞춤' : '⤢ 크게';
      applyZoom();
    });
    $('modal').addEventListener('click', function (e) {
      if (e.target === $('modal')) closePreview();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && $('modal').classList.contains('open')) closePreview();
    });
    window.addEventListener('resize', function () {
      if ($('modal').classList.contains('open')) applyZoom();
    });

    $('pdfBtn').addEventListener('click', savePdf);
    $('pngBtn').addEventListener('click', savePng);
    $('xlsxBtn').addEventListener('click', saveXlsx);
    $('mPdf').addEventListener('click', savePdf);
    $('mPng').addEventListener('click', savePng);
    $('mXlsx').addEventListener('click', saveXlsx);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
