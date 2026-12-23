// Prepare this app's full Wrangler D1 SQL export for import into an empty
// database. This program never runs SQL and does not connect to Cloudflare.
import { createReadStream, openSync, closeSync, rmSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'

// A single D1 row can be much larger than one SQL statement. Wrangler writes
// each INSERT on one line, with single quotes doubled inside its text values.
const limit = 90_000
const scratch = 'riot_restore_text'
const insert = /^\s*INSERT INTO ["`]?riot_\w+["`]?\s*(?:\([^)]*\))?\s*VALUES\s*\(/i

function shorten(line, write) {
  if (!insert.test(line)) throw Error('Unsupported large record.')
  const fields = []
  let result = '',
    start = 0
  for (let i = line.indexOf("'"); i >= 0; i = line.indexOf("'", start)) {
    if (/[xX]/.test(line[i - 1])) throw Error('Unexpected binary literal.')
    let end = i
    do {
      end = line.indexOf("'", end + 1)
      if (end < 0) throw Error('Truncated text field.')
      if (line[end + 1] !== "'") break
      end++
    } while (true)
    const text = line.slice(i + 1, end)
    result += line.slice(start, i)
    if (Buffer.byteLength(text) < 10000) result += line.slice(i, end + 1)
    else {
      result += '(SELECT value FROM ' + scratch + ' WHERE id=' + fields.length + ')'
      fields.push(text.replaceAll("''", "'"))
    }
    start = end + 1
  }
  result += line.slice(start)
  if (!fields.length || Buffer.byteLength(result) > limit) throw Error('Unsupported row layout.')
  write('CREATE TABLE ' + scratch + ' (id INTEGER PRIMARY KEY, value TEXT NOT NULL);')
  fields.forEach((text, id) => {
    write('INSERT INTO ' + scratch + ' VALUES(' + id + ",'');")
    // for…of keeps Unicode code points intact even at a chunk boundary.
    let chunk = ''
    const flush = () => {
      write(
        'UPDATE ' +
          scratch +
          " SET value=value||'" +
          chunk.replaceAll("'", "''") +
          "' WHERE id=" +
          id +
          ';',
      )
      chunk = ''
    }
    for (const char of text) {
      chunk += char
      if (chunk.length >= 16000) flush()
    }
    if (chunk) flush()
  })
  write(result)
  write('DROP TABLE ' + scratch + ';')
}

async function prepare(input, output) {
  const fd = openSync(output, 'wx', 0o600)
  const write = (line) => {
    if (Buffer.byteLength(line) > limit) throw Error('Oversized statement.')
    writeFileSync(fd, line + '\n')
  }
  let groups = false,
    rows = 0,
    complete = false
  try {
    const lines = createInterface({
      input: createReadStream(input, { encoding: 'utf8' }),
      crlfDelay: Infinity,
    })
    for await (const line of lines) {
      if (insert.test(line) && !line.trimEnd().endsWith(';')) throw Error('Truncated record.')
      if (/^\s*INSERT INTO ["`]?riot_groups["`]?\s/i.test(line)) groups = true
      if (Buffer.byteLength(line) > limit) {
        shorten(line, write)
        rows++
      } else write(line)
    }
    if (!groups) throw Error('Missing squad records.')
    complete = true
  } finally {
    closeSync(fd)
    if (!complete) rmSync(output, { force: true })
  }
  console.log('Ready for a restore rehearsal. Large rows prepared: ' + rows)
}

const [, , input, output] = process.argv
if (!input || !output || process.argv.length !== 4) {
  console.error('Usage: node prepare-d1.mjs squad.sql ready.sql')
  process.exitCode = 1
} else
  try {
    await prepare(input, output)
  } catch (error) {
    console.error(
      error.code === 'EEXIST'
        ? 'Choose a new filename. The existing file is unchanged.'
        : 'Could not prepare this backup. Check the paths and use a complete Padel Riot D1 export.',
    )
    process.exitCode = 1
  }
