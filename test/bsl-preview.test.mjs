import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'client.js'), 'utf8');
let registration;
const sandbox = { window: { __ModuleLoader__: { load(value) { registration = value; } } } };
vm.runInNewContext(source, sandbox, { filename: 'client.js' });

const fakeReact = {
  createElement: () => null,
  useCallback: (fn) => fn,
  useEffect: () => {},
  useMemo: (fn) => fn(),
  useRef: (value) => ({ current: value ?? null }),
  useState: (value) => [value, () => {}],
};
const moduleExports = registration.factory((name) => {
  if (name === 'react') return fakeReact;
  throw new Error('unexpected require: ' + name);
});
const helpers = moduleExports.__test;
const plain = (value) => JSON.parse(JSON.stringify(value));

test('client module registers the renderer and exposes test helpers', () => {
  assert.equal(registration.id, 'dsh-1c-bsl-preview');
  assert.equal(typeof moduleExports.apply, 'function');
  assert.deepEqual(Array.from(moduleExports.inject), ['slots', 'locale', 'documentPreviews']);
  for (const name of ['tokenizeBsl', 'escapeRegExp', 'findMatches', 'lineSegments', 'extensionOf']) {
    assert.equal(typeof helpers[name], 'function', name);
  }
});

test('highlights keywords, procedures, strings, and comments', () => {
  const lines = [
    'Процедура Тест(Парам) Экспорт',
    '    Стр = "Привет ""мир"""; // коммент',
    'Если Истина Тогда Возврат; КонецЕсли',
  ];
  const tokens = helpers.tokenizeBsl(lines);
  const line0 = tokens[0];
  assert.equal(lines[0].slice(line0[0].from, line0[0].to), 'Процедура');
  assert.equal(line0[0].cls, 'tok-keyword');
  assert.equal(lines[0].slice(line0[1].from, line0[1].to), 'Тест');
  assert.equal(line0[1].cls, 'tok-function');

  const line1 = tokens[1];
  const string = line1.find((token) => token.cls === 'tok-string');
  assert.ok(string);
  assert.equal(lines[1].slice(string.from, string.to), '"Привет ""мир"""');
  const comment = line1[line1.length - 1];
  assert.equal(comment.cls, 'tok-comment');
  assert.equal(lines[1].slice(comment.from, comment.to), '// коммент');

  const line2 = Array.from(tokens[2], (token) => [lines[2].slice(token.from, token.to), token.cls]);
  assert.deepEqual(line2, [
    ['Если', 'tok-keyword'],
    ['Истина', 'tok-constant'],
    ['Тогда', 'tok-keyword'],
    ['Возврат', 'tok-keyword'],
    [';', 'tok-punctuation'],
    ['КонецЕсли', 'tok-keyword'],
  ]);
});

test('keeps a multiline string highlighted across lines', () => {
  const lines = ['Текст = "начало', '|продолжение";', 'А = 1;'];
  const tokens = helpers.tokenizeBsl(lines);
  const first = tokens[0].find((token) => token.cls === 'tok-string');
  assert.ok(first);
  assert.equal(lines[0].slice(first.from, first.to), '"начало');
  const continuation = tokens[1].find((token) => token.cls === 'tok-string');
  assert.ok(continuation);
  assert.equal(lines[1].slice(continuation.from, continuation.to), '|продолжение"');
  const last = Array.from(tokens[2], (token) => [lines[2].slice(token.from, token.to), token.cls]);
  assert.deepEqual(last, [['=', 'tok-punctuation'], ['1', 'tok-constant'], [';', 'tok-punctuation']]);
});

test('highlights a single-quoted date literal as one constant', () => {
  const lines = ["Дата = '20240131';"];
  const tokens = helpers.tokenizeBsl(lines);
  const constants = Array.from(tokens[0])
    .filter((token) => token.cls === 'tok-constant')
    .map((token) => lines[0].slice(token.from, token.to));
  assert.deepEqual(constants, ["'20240131'"]);
});

test('highlights preprocessor directives and annotations', () => {
  const lines = ['#Если Сервер Тогда', '&НаСервере'];
  const tokens = helpers.tokenizeBsl(lines);
  assert.equal(lines[0].slice(tokens[0][0].from, tokens[0][0].to), '#Если');
  assert.equal(tokens[0][0].cls, 'tok-keyword');
  assert.ok(tokens[1].some((token) => token.cls === 'tok-keyword' && lines[1].slice(token.from, token.to) === '&НаСервере'));
});

test('findMatches handles case sensitivity and literal special characters', () => {
  const lines = ['abc ABC abc', 'abc'];
  const all = helpers.findMatches(lines, 'abc', false);
  assert.equal(all.matches.length, 4);
  assert.equal(all.limited, false);
  assert.deepEqual(plain(all.matches[0]), { line: 0, from: 0, to: 3 });
  assert.deepEqual(plain(all.matches[3]), { line: 1, from: 0, to: 3 });
  assert.equal(helpers.findMatches(lines, 'abc', true).matches.length, 3);
  assert.equal(helpers.findMatches(['a.b axb a+b'], '.', false).matches.length, 1);
  assert.equal(helpers.findMatches(['a+b a+b'], '+', true).matches.length, 2);
  assert.deepEqual(plain(helpers.findMatches(['abc'], '', false)), { matches: [], limited: false });
});

test('extensionOf reads the suffix from resource addresses', () => {
  assert.equal(helpers.extensionOf('D:/work/Mod.BSL?host=local'), 'bsl');
  assert.equal(helpers.extensionOf('file:///x/%D0%BC%D0%BE%D0%B4.os#L10'), 'os');
  assert.equal(helpers.extensionOf('C:\\work\\Mod.bsl'), 'bsl');
  assert.equal(helpers.extensionOf('README'), '');
  assert.equal(helpers.extensionOf(undefined), '');
});
