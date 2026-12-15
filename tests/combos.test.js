/* 逢人配（红桃级牌）歧义解读的回归测试。
 *
 * 同一手牌里的万能牌常常能让它同时满足多种牌型/多个窗口，例如
 *   9,9,K,K,万能   -> 999+KK 或 KKK+99
 *   2,3,4,5,万能   -> A2345 或 23456
 *   10,10,J,J,万能,万能 -> 三连对 或 钢板
 * 引擎必须取"最强"的那种解读：否则提示（genAll）按强的算、真正出牌时按弱的算，
 * 玩家会被提示"能管"然后再也打不过去。四种牌型都出过这个问题。
 */
const GD = require('../game/engine.js');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  → ' + JSON.stringify(extra) : '')); }
}

const LEVEL = 7;                       // 级牌 7，红桃 7 是万能牌
const C = (r, s) => ({ r: r, s: s });
const WILD = () => C(7, 1);            // 红桃 7
const key = (ev) => (ev ? ev.type + '/' + ev.key : 'null');

console.log('\n[1] 三带二：2+2+1 取强的三张');
{
  // 9,9 + K,K + 万能：应读作 KKK+99，而不是 999+KK
  const ev = GD.evaluateSelection([C(9, 0), C(9, 1), C(13, 0), C(13, 1), WILD()], LEVEL);
  ok('识别为三带二', ev && ev.type === 'fullhouse', key(ev));
  ok('按 K 作三张（key=13）', ev && ev.key === GD.powerOfRank(13, LEVEL), key(ev));

  const lower = GD.evaluateSelection([C(12, 0), C(12, 1), C(12, 2), C(11, 0), C(11, 1)], LEVEL);
  ok('能压过 QQQ+JJ', GD.beats(ev, lower), { mine: key(ev), theirs: key(lower) });
}

console.log('\n[2] 顺子：多个窗口都成立时取最大的');
{
  /* 混花色，避免被识别成同花顺 */
  const ev = GD.evaluateSelection([C(2, 0), C(3, 1), C(4, 2), C(5, 3), WILD()], LEVEL);
  ok('识别为顺子', ev && ev.type === 'straight', key(ev));
  ok('最大窗口 top=6', ev && ev.key === 6, key(ev));
}

console.log('\n[3] 顺子的 A 两端仍然正确');
{
  const low = GD.evaluateSelection([C(14, 0), C(2, 1), C(3, 2), C(4, 3), C(5, 0)], LEVEL);
  ok('A2345 成立且 top=5', low && low.type === 'straight' && low.key === 5, key(low));
  const high = GD.evaluateSelection([C(10, 0), C(11, 1), C(12, 2), C(13, 3), C(14, 0)], LEVEL);
  ok('10JQKA 成立且 top=14', high && high.type === 'straight' && high.key === 14, key(high));
}

console.log('\n[4] 三连对 / 钢板：按要压制的牌型优先');
{
  const cards = [C(10, 0), C(10, 1), C(11, 0), C(11, 1), WILD(), WILD()];
  const tube = GD.evaluateSelection(cards, LEVEL, 'tube');
  ok('prefer=tube 时读作三连对', tube && tube.type === 'tube', key(tube));
  ok('三连对 top=12（10-J-Q）', tube && tube.key === 12, key(tube));

  const plate = GD.evaluateSelection(cards, LEVEL, 'plate');
  ok('prefer=plate 时读作钢板', plate && plate.type === 'plate', key(plate));
  ok('钢板 top=11（10-10-10 + J-J-J）', plate && plate.key === 11, key(plate));
}

console.log('\n[5] genAll 产出的每一手都能按同一牌型重新判定');
{
  /* 固定牌例，覆盖带万能牌的四种牌型；不引入随机数，保证可复现。 */
  const hands = [
    [C(9, 0), C(9, 1), C(13, 0), C(13, 1), WILD()],
    [C(2, 0), C(3, 0), C(4, 0), C(5, 0), WILD()],
    [C(10, 0), C(10, 1), C(11, 0), C(11, 1), WILD(), WILD()],
    [C(5, 0), C(6, 0), C(7, 0), C(8, 0), C(9, 0)],
  ];
  let checked = 0, broken = [];
  hands.forEach((hand, i) => {
    GD.genAll(hand, LEVEL).forEach((c) => {
      const prefer = c.n === 6 ? c.type : undefined;
      const ev = GD.evaluateSelection(c.cards, LEVEL, prefer);
      checked++;
      if (!ev || ev.key < c.key) broken.push({ hand: i, gen: key(c), ev: key(ev) });
    });
  });
  ok('genAll(' + checked + ' 手) 中没有"提示比实际更强"的组合', broken.length === 0, broken.slice(0, 3));
}

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
