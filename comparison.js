'use strict';

// The report uses the two already-decoded canvases. Mirroring is part of each
// view. Do not mirror again or apply CSS transforms to the exported pixels.
const comparison = (() => {
  const signed = n => n > 0 ? '+' + n : String(n);
  const label = (p, en) => {
    const cat = p.character === 'cat';
    const name = en ? (cat ? 'Cat' : 'Pilot') : (cat ? '胖橘' : '小信使');
    const orientation = en ? (p.mirror ? 'mirrored' : 'normal') : (p.mirror ? '镜像' : '原向');
    return name + ' · ' + orientation;
  };

  function difference(a, b, en) {
    const score = signed(b.score - a.score);
    const arcs = signed(b.arcs - a.arcs);
    if (arcs === '0') return en ? 'Score ' + score + '   Same arcs' : '分数 ' + score + '   弧线数不变';
    return en ? 'Score ' + score + '    Arcs ' + arcs : '分数 ' + score + '    弧线数 ' + arcs;
  }

  function deltaText(a, b, en) {
    return 'B − A    ' + difference(a, b, en);
  }

  function render(a, b, en) {
    const page = document.createElement('canvas');
    page.width = 576;
    page.height = 560;
    const c = page.getContext('2d');
    const ink = '#0c1319', white = '#f4f8f5', grey = '#b8c9ce', mint = '#7ce4c9';
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const write = (text, x, y, size, color, weight = 600, align = 'left', max = 240) => {
      c.font = weight + ' ' + size + 'px system-ui, sans-serif';
      c.fillStyle = color;
      c.textAlign = align;
      c.fillText(text, x, y, max);
    };

    rect(0, 0, 576, 560, ink);
    rect(32, 23, 6, 22, mint);
    write('Signal Cube', 49, 43, 24, white, 750);
    write(en ? 'SIMULATED  /  RGB565' : '模拟信号  /  RGB565', 544, 42, 17, grey, 600, 'right');
    rect(32, 60, 512, 1, '#39505c');

    [a, b].forEach((p, i) => {
      const x = 32 + 272 * i;
      const source = p.preview;
      if (!source || source.width !== 240 || source.height !== 240) throw Error('Missing capture');
      write((i ? 'B' : 'A') + '   #' + p.frame, x, 90, 20, white);
      write((p.ms / 1000).toFixed(2) + ' s', x + 240, 90, 18, grey, 500, 'right');
      rect(x - 1, 103, 242, 242, '#3f525a');
      c.drawImage(source, x, 104);
      write(label(p, en), x, 374, 18, grey, 500);
      const state = states.find(s => p.ms % 32000 < s[0]);
      write(String(p.score), x, 430, 48, white, 700);
      write(state[4].split('|')[Number(en)], x + 240, 408, 21, mint, 650, 'right', 152);
      const count = p.arcs + (en ? (p.arcs === 1 ? ' arc' : ' arcs') : ' 道弧线');
      write(count, x + 240, 435, 19, white, 550, 'right');
    });
    rect(32, 462, 512, 68, '#192e34');
    rect(32, 462, 4, 68, mint);
    write('B − A', 53, 504, 23, mint, 750);
    write(difference(a, b, en), 523, 504, 24, white, 650, 'right', 368);
    return page;
  }

  function save(a, b, en) {
    const part = p => p.character + '-' + p.frame + (p.mirror ? '-m' : '');
    const anchor = document.createElement('a');
    anchor.download = 'signal-cube-' + part(a) + '-vs-' + part(b) + (en ? '-en' : '-zh') + '.png';
    anchor.href = render(a, b, en).toDataURL('image/png');
    anchor.click();
  }
  return {deltaText, save};
})();

if (typeof module !== 'undefined') module.exports = comparison;
