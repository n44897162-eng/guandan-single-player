/* 提示（hint）排序回归：
 * - 有能出的散牌时，不要为了多出几张就把同点的四张拆开
 * - 手牌只剩炸弹时，应该出炸弹，而不是把它拆成三张/对子
 * - 两组炸弹时，先出大的那组
 *
 * hintScore 定义在 app.js 里（UI 层），这里用 vm 取出真实实现来测，
 * 避免复制一份评分逻辑导致测试和线上行为漂移。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const GD = require('../game/engine.js');
const LEVEL = 2;

const appSrc = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const src = appSrc.match(/function hintScore\(cb, hand, level, g\) \{[\s\S]*?\n  \}/);
if (!src) {
  console.log('\n✗ 找不到 hintScore（app.js 结构变了？）');
  process.exit(1);
}
const hintScore = vm.runInNewContext('(function (GD) {' + src[0] + '; return hintScore; })(GD)', { GD });

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  → ' + JSON.stringify(extra) : '')); }
}

/* 花色按顺序给，避免两副牌同点撞 id */
function handOf(spec) {
  const out = [], seen = {};
  spec.forEach(r => {
    seen[r] = seen[r] || 0;
    const deck = seen[r]++;
    out.push({ r: r, s: deck * 4 + Object.keys(seen).indexOf(String(r)) % 4, id: r + 'x' + deck });
  });
  return out;
}

function ranked(hand) {
  return GD.genAll(hand, LEVEL)
    .map(c => GD.evaluateSelection(c.cards, LEVEL))
    .filter(Boolean)
    .map(ev => ({ ev: ev, sc: hintScore(ev, hand, LEVEL, null) }))
    .sort((a, b) => b.sc - a.sc);
}

console.log('\n[1] 只剩炸弹：出炸弹，不拆');
{
  const hand = handOf([9, 9, 9, 9, 9, 9, 4, 4, 4, 4]);
  const top = ranked(hand)[0];
  ok('首选是炸弹', GD.isBomb(top.ev), top.ev && top.ev.type);
  ok('首选用的是更大的那组（9）', GD.isBomb(top.ev) && top.ev.key >= 9, top.ev && top.ev.key);
}

console.log('\n[2] 炸弹 + 两张散牌：先出散的，不碰炸弹');
{
  const hand = handOf([7, 7, 7, 7, 3, 11]);
  const list = ranked(hand);
  const top = list[0];
  ok('首选不是拆开的三张/对子', top.ev.type !== 'triple' && top.ev.type !== 'pair', top.ev.type);
  ok('首选是散牌', top.ev.type === 'single', top.ev.type);
  /* 这张手牌里 7 只有四张：出三张或对子必然拆炸弹，两者都必须排在真炸弹后面 */
  const bombAt = list.findIndex(x => GD.isBomb(x.ev));
  const broken = list.findIndex(x => !GD.isBomb(x.ev) && x.ev.cards.some(c => c.r === 7));
  ok('拆开的 7 排在真炸弹之后', broken < 0 || bombAt < 0 || bombAt < broken,
    { bombAt: bombAt, broken: broken });
}

console.log('\n[3] 炸弹 + 能出的单张：单张优先于炸弹');
{
  const hand = handOf([7, 7, 7, 7, 5, 9, 13]);
  const list = ranked(hand);
  ok('首选是单张', list[0].ev.type === 'single', list[0].ev.type);
  ok('拆开的同点三张排在炸弹之后', (() => {
    const t = list.findIndex(x => x.ev.type === 'triple');
    const b = list.findIndex(x => GD.isBomb(x.ev));
    return t < 0 || b < 0 || b < t;
  })());
}

console.log('\n[4] 普通手牌不受影响：对子优先于单张');
{
  const hand = handOf([6, 6, 10, 10, 2]);
  const top = ranked(hand)[0];
  ok('首选是对子', top.ev.type === 'pair', top.ev.type);
}

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
