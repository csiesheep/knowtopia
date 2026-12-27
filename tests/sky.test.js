import test from 'node:test';
import assert from 'node:assert/strict';
import { PHASES, light, moon, weather } from '../src/shared/sky.js';

test('白天、傍晚、晚上', () => { for (const [h, want] of [[5, 'night'], [6, 'day'], [16, 'day'], [17, 'dusk'], [20, 'dusk'], [21, 'night']]) assert.equal(light(new Date(2026, 5, 1, h)), want, String(h)); });
test('天氣：同一個時間永遠一樣；多半是晴天；雪只在冬天；彩虹只在雨剛停、天還亮的時候', () => {
  const n = {}, all = []; for (let t = new Date(2026, 0, 1); t.getFullYear() < 2028; t = new Date(t.getTime() + 30 * 60e3)) all.push([t, weather(t)]);
  for (const [t, w] of all) {
    n[w] = (n[w] || 0) + 1; if (w === 'snow') assert.ok([11, 0, 1].includes(t.getMonth()), String(t));
    if (w === 'rainbow') { assert.notEqual(light(t), 'night'); assert.equal(weather(new Date(t.getTime() - 100 * 60e3)), 'rain', '彩虹之前在下雨 ' + t); }
  }
  assert.deepEqual(all.map((x) => weather(x[0])), all.map((x) => x[1])); const part = (w) => n[w] / all.length;
  assert.ok(part('sun') > 0.5 && part('cloud') > 0.12 && part('rain') > 0.12 && part('rainbow') > 0.03 && part('snow') > 0.02, JSON.stringify(n));
});
test('月亮跟真的一樣', () => {
  for (const [day, want] of [['2025-03-14T06:55Z', '滿月'], ['2026-01-03T10:03Z', '滿月'], ['2026-08-12T17:37Z', '新月'], ['2026-12-24T01:28Z', '滿月'], ['2027-01-07T20:24Z', '新月']]) assert.equal(moon(new Date(day)).name, want, day);
  assert.equal(new Set(Array.from({ length: 30 }, (_, i) => moon(new Date(2026, 5, i)).name)).size, PHASES.length);
});
