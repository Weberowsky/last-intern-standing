import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REASONS, STYLE, styleText, toSend } from '../src/index.ts';

test('a reply leaves the office without the intern\'s signature, and with every other word', () => {
  assert.equal(toSend('No, I only lift pianos one key at a time. Best, M.'), 'No, I only lift pianos one key at a time.');
  assert.equal(toSend('This remains an open item.\n\nKind regards,\nDot'), 'This remains an open item.');
  assert.equal(toSend('Happy to help!\n\nWarmly,\nKip III'), 'Happy to help!');
  for (const t of ['I did my best.', 'Sunday works best, Maria.', 'So sorry for the wait! Warmest regards!', 'You are the best, Dot knows it.', 'Best, M.']) assert.equal(toSend(t), t);
});
test('the style is the complaints turned around, each once', () => {
  const t = styleText(['sorry', 'long']);
  assert.ok(t.includes(STYLE.sorry.rule) && t.includes(STYLE.long.rule) && !t.includes(STYLE.cold.rule));
  assert.ok(t.endsWith('The message:\n'));
  assert.equal(new Set(REASONS.map((r) => STYLE[r].short)).size, REASONS.length);
});
