// Run: node --test test/*.test.mjs   (Node 22.18 or newer)
// Drives the hooks in hooks/register.ts with a stand-in for the Claude engine.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { register } from '../hooks/register.ts'

function hooks() {
  const found = {}
  register((name, ...rest) => { found[name] = rest.at(-1) })
  return found
}

const tick = () => new Promise(resolve => setTimeout(resolve, 5))

test('session start waits for /handoffs to be registered', async () => {
  let isRegistered = false
  const $ = { command: { register: async () => { await tick(); isRegistered = true } } }
  const result = await hooks()['session.start']($, { cwd: '/' }, async () => {
    assert.equal(isRegistered, true, 'the session went on before the command was registered')
    return 'started'
  })
  assert.equal(result, 'started')
})

test('session start survives a failure to register /handoffs', async () => {
  const stray = []
  const onStray = error => stray.push(error)
  process.on('unhandledRejection', onStray)
  try {
    const $ = { command: { register: async () => { await tick(); throw new Error('no commands here') } } }
    assert.equal(await hooks()['session.start']($, { cwd: '/' }, async () => 'started'), 'started')
    await tick()
    await tick()
    assert.deepEqual(stray, [])
  } finally {
    process.off('unhandledRejection', onStray)
  }
})

test('only agents sent to Opus, Sonnet or Haiku that were allowed to run are counted', async () => {
  const on = hooks()
  const $ = { command: { register: async () => {} } }
  await on['session.start']($, { cwd: '/' }, async () => ({}))
  const call = (model, ran = { result: {} }) => on['tool.call']($, { tool: 'Agent', model }, async () => ran)
  assert.match((await on['command.run']($, {}, null)).text, /^No work handed/)
  await call('haiku')
  await call('sonnet')
  await call('sonnet')
  await call(undefined)
  await call('opus')
  await call('constructor')
  const denied = { deny: 'not allowed' }
  assert.equal(await call('haiku', denied), denied)
  assert.match((await on['command.run']($, {}, null)).text, /1 to Opus, 2 to Sonnet, 1 to Haiku/)
  await on['session.start']($, { cwd: '/' }, async () => ({}))
  assert.match((await on['command.run']($, {}, null)).text, /^No work handed/)
})

test('the guidance goes to Opus and Sonnet main threads once, never to Haiku or a thread with no Agent tool', async () => {
  const compose = hooks()['prompt.compose']
  const base = { id: 'intro', text: 'base', scope: 'shared' }
  const run = (model, tools, sections = [base]) => compose({}, { model, tools }, async () => ({ sections }))
  const opus = await run('claude-opus-5-5', ['Agent', 'Bash'])
  assert.deepEqual(opus.sections.map(s => s.id), ['intro', 'lighter-model-handoff:guidance'])
  assert.doesNotMatch(opus.sections[1].text, /You are on Sonnet now/)
  assert.match(opus.sections[1].text, /get_session on yourself.*cache_read_tokens.*hand over with a note/)
  assert.match((await run('claude-sonnet-5-5', ['Agent'])).sections[1].text, /You are on Sonnet now/)
  assert.deepEqual((await run('claude-haiku-5-5', ['Agent'])).sections, [base])
  assert.deepEqual((await run('claude-opus-5-5', ['Bash'])).sections, [base])
  const again = await run('claude-opus-5-5', ['Agent'], opus.sections)
  assert.deepEqual(again.sections.map(s => s.id), ['intro', 'lighter-model-handoff:guidance'])
})

test('odd input from the engine never throws: no tool list, no tool result, extra prompt fields', async () => {
  const on = hooks()
  const base = { id: 'intro', text: 'base', scope: 'shared' }
  const composed = { sections: [base], note: 'kept' }
  assert.equal(await on['prompt.compose']({}, { model: 'claude-opus-5-5' }, async () => composed), composed)
  const withTools = await on['prompt.compose']({}, { model: 'claude-opus-5-5', tools: ['Agent'] }, async () => composed)
  assert.equal(withTools.note, 'kept')
  assert.equal(withTools.sections.length, 2)
  assert.equal(await on['tool.call']({}, { tool: 'Agent', model: 'haiku' }, async () => undefined), undefined)
})

test('the helper agents are counted by name, and a named model wins', async () => {
  const on = hooks()
  const $ = { command: { register: async () => {} } }
  await on['session.start']($, { cwd: '/' }, async () => ({}))
  const call = input => on['tool.call']($, { tool: 'Agent', ...input }, async () => ({ result: {} }))
  await call({ subagent_type: 'reader' })
  await call({ subagent_type: 'worker' })
  await call({ subagent_type: 'reader', model: 'opus' })
  assert.match((await on['command.run']($, {}, null)).text, /1 to Opus, 1 to Sonnet, 1 to Haiku/)
})
