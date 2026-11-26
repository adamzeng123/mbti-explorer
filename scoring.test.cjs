const { test } = require('node:test');
const assert = require('node:assert/strict');
const { questions, dimensions, profiles, calculate } = require('./data.js');

test('32 unique prompts are balanced across four dimensions', () => {
  assert.equal(questions.length, 32);
  assert.equal(new Set(questions.map(q => q.text)).size, 32);
  dimensions.forEach((d, index) => {
    d.pair.split('').forEach(pole => assert.equal(questions.filter(q => q.dimension === index && q.pole === pole).length, 4));
  });
});
test('all neutral answers preserve uncertainty', () => {
  const result = calculate(Array(32).fill(0));
  assert.equal(result.type, 'XXXX');
  result.axes.forEach(a => assert.equal(a.leftPercent, 50));
});
test('all 16 extreme profiles map to the intended type including reverse items', () => {
  assert.equal(Object.keys(profiles).length, 16);
  for (const type of Object.keys(profiles)) {
    const answers = questions.map(q => q.pole === type[q.dimension] ? 2 : -2);
    const result = calculate(answers);
    assert.equal(result.type, type);
    result.axes.forEach((a, i) => assert.equal(a.leftPercent, type[i] === a.pair[0] ? 100 : 0));
  }
});
test('uniform agreement cannot favor one pole in a balanced dimension', () => {
  assert.equal(calculate(Array(32).fill(2)).type, 'XXXX');
  assert.equal(calculate(Array(32).fill(-2)).type, 'XXXX');
});
test('one response changes only its own dimension and flips correctly', () => {
  const answers = Array(32).fill(0);
  answers[1] = 2;
  const result = calculate(answers);
  assert.equal(result.type, 'IXXX');
  assert.equal(result.axes[0].score, -2);
  assert.equal(result.axes[0].leftPercent, 44);
  result.axes.slice(1).forEach(a => assert.equal(a.score, 0));
});
test('incomplete and malformed submissions cannot produce results', () => {
  for (const input of [null, [], Array(31).fill(0), Array(32).fill(null), Array(32).fill(3), Array(32).fill('0'), Array(32).fill(0.5)]) assert.throws(() => calculate(input));
});
