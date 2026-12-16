// node test.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('index.html', import.meta.url), 'utf8');
for (const [, js] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) new Function(js); // syntax check
const core = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const {forbidden, norm, parseExercise, starter, program, readResult, retry, whyRejected} = new Function(core + 'return {forbidden, norm, parseExercise, starter, program, readResult, retry, whyRejected}')();

assert.equal(forbidden(starter('int my_strlen(char const *str)')), '');
assert.equal(forbidden('// printf("x")\nvoid f(void) { my_putchar(\'a\'); }'), '');
assert.match(forbidden('void f(void) { printf("x"); }'), /printf/);
assert.match(forbidden('  #include <stdio.h>'), /include/);
assert.match(forbidden('int main(void) {}'), /main/);
assert.equal(norm('a \r\nb\n\n'), 'a\nb');
const ex = parseExercise('```json\n{"title":"t","statement":"s","prototype":"int f(void);","solution":"x","main":"y"}\n```');
assert.equal(ex.prototype, 'int f(void)');
assert.throws(() => parseExercise('{"title":"t"}'));
assert.ok(program('A', 'B').indexOf('A') < program('A', 'B').indexOf('#include <stdio.h>'));
const run = readResult({didExecute: true, code: 139, stdout: [{text: 'a'}], stderr: [{text: 'Program terminated with signal SIGSEGV (11)'}], buildResult: {code: 0, stderr: []}});
assert.deepEqual([run.compiled, run.signal, run.out], [true, 'SIGSEGV', 'a']);
assert.equal(readResult({didExecute: false, buildResult: {code: 1, stderr: [{text: 'error: x'}]}}).compiled, false);
assert.throws(() => readResult({didExecute: false, buildResult: {code: 0}}));
const answers = codes => () => Promise.resolve({status: codes.shift()});
assert.equal((await retry(answers([500, 200]), 0)).status, 200);
assert.equal((await retry(answers([500, 502, 503, 200]), 0)).status, 503);
assert.equal((await retry(answers([429, 200]), 0)).status, 429);
const dup = parseExercise(JSON.stringify({title: 't', statement: 's', prototype: 'void f(void)', solution: 'void my_putchar(char c) { write(1, &c, 1); }\nvoid f(void){}', main: 'y'}));
assert.equal(dup.solution, 'void my_putchar(char c);\nvoid f(void){}');
assert.equal(whyRejected({compiled: true, signal: '', status: 0, out: 'a'}), '');
assert.match(whyRejected({compiled: false, log: 'error: boom'}), /boom/);
console.log('ok');
