import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { commands, hostFrom, PORT } from '../src/website/setup/commands'

test('only a plain web address reaches the commands people paste', () => {
  assert.equal(hostFrom(' https://Padel.Example.org/ '), 'padel.example.org')
  assert.equal(hostFrom('padel.example.org'), 'padel.example.org')
  assert.equal(hostFrom('pádel.example.org'), 'xn--pdel-5na.example.org')
  for (const bad of [
    '',
    'localhost',
    '127.0.0.1',
    'padel.example.org:8080',
    'a b.com',
    'a.com;ls',
    '$(ls).com',
    '`ls`.com',
    "a'b.com",
  ])
    assert.equal(hostFrom(bad), null, bad)
})

test('the coached commands match the project and its self-hosting guide', () => {
  const guide = readFileSync('docs/self-hosting.md', 'utf8')
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'))
  for (const line of [...commands.get, ...commands.start]) {
    const script = /^npm (?:run )?(\w+)$/.exec(line)?.[1]
    if (script && script !== 'ci') assert.ok(scripts[script], line)
  }
  for (const line of commands.start) assert.ok(guide.includes(line), line)
  for (const line of commands.address(null)) assert.ok(guide.includes(line.slice(7).split('=')[0]), line)
  assert.ok(guide.includes('RIOT_TRUSTED_PROXIES=127.0.0.1'))
  assert.ok(guide.includes('| `' + PORT + '`'))
})
