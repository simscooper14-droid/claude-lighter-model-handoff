#!/usr/bin/env node
// Keeps CLAUDE.md in step with the mod text in hooks/register.ts.
//   node scripts/sync-claude-md.mjs          rewrite CLAUDE.md
//   node scripts/sync-claude-md.mjs --check  exit 1 if CLAUDE.md differs
import { readFileSync, writeFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// Config
const CONSTANT = 'GUIDANCE'
const HEADER = '<!-- Cloud threads don\'t run this mod, so its guidance lives here too. It is for the main thread only, not subagents or Haiku. Generated from hooks/register.ts; change that file, then regenerate this one. -->'

const root = new URL('../', import.meta.url)
const source = readFileSync(new URL('hooks/register.ts', root), 'utf8').replace(/\r\n/g, '\n')

// Run only the constant declarations above `export const register`, so JavaScript
// itself handles escapes and ${...}. Anything it can't resolve throws.
const end = source.indexOf('export const register')
if (end < 0) throw new Error('hooks/register.ts: "export const register" not found')
const declarations = source
  .slice(0, end)
  .replace(/^import .*$/gm, '')
  .replace(/^((?:const|let) \w+)\s*:[^=\n]+=/gm, '$1 =') // drop type annotations
const value = runInNewContext(`${declarations}\n;${CONSTANT}`)
if (typeof value !== 'string') throw new Error(`hooks/register.ts: ${CONSTANT} is not a string`)

const expected = `${HEADER}\n\n${value}\n`
const target = new URL('CLAUDE.md', root)

if (!process.argv.includes('--check')) {
  writeFileSync(target, expected)
  console.log('CLAUDE.md written.')
} else {
  const lines = text => text.replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n')
  const have = lines(readFileSync(target, 'utf8'))
  const want = lines(expected)
  let start = 0
  while (start < have.length && start < want.length && have[start] === want[start]) start++
  if (start === have.length && start === want.length) {
    console.log('CLAUDE.md matches hooks/register.ts.')
  } else {
    let a = have.length
    let b = want.length
    while (a > start && b > start && have[a - 1] === want[b - 1]) { a--; b-- }
    const show = (mark, list) => [
      ...list.slice(0, 10).map(line => mark + line),
      ...(list.length > 10 ? [`${mark}... ${list.length - 10} more lines`] : []),
    ]
    console.error([
      '--- CLAUDE.md',
      '+++ generated from hooks/register.ts',
      `@@ -${start + 1},${a - start} +${start + 1},${b - start} @@`,
      ...show('-', have.slice(start, a)),
      ...show('+', want.slice(start, b)),
      'Fix: edit hooks/register.ts, then run: node scripts/sync-claude-md.mjs',
    ].join('\n'))
    process.exitCode = 1
  }
}
