// Run: node --test test/*.test.mjs
// Pins what the helper agents may use. Widening a list must be a deliberate change here too.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const dir = new URL('../.claude/agents/', import.meta.url)
const PINNED = {
  'reader.md': ['name: reader', 'description', 'tools: Read, Grep, Glob', 'model: haiku'],
  'worker.md': ['name: worker', 'description', 'tools: Read, Grep, Glob, Edit, Write, Bash', 'model: sonnet'],
}

test('there are no helper agents beyond the pinned ones', () => {
  assert.deepEqual(readdirSync(dir, { recursive: true }).sort(), Object.keys(PINNED))
})

for (const [file, pinned] of Object.entries(PINNED)) {
  test(`${file} has exactly its pinned settings`, () => {
    const text = readFileSync(new URL(file, dir), 'utf8').replace(/\r\n/g, '\n')
    const front = text.match(/^---\n([\s\S]*?)\n---\n/)
    assert.ok(front, 'no frontmatter: every tool would be allowed')
    // Every line counts, so an added mcpServers, hooks, permissionMode or second tools line fails too.
    const lines = front[1].split('\n').map(line => line.replace(/^description: .+/, 'description'))
    assert.deepEqual(lines, pinned)
  })
}
