// Fails when a repository file contains invisible Unicode characters, which
// attacks such as GlassWorm use to hide code from review.
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync } from 'node:fs'

// Zero-width, bidi, variation selector, tag, private use and control characters
const INVISIBLE = /[\p{Default_Ignorable_Code_Point}\p{Cf}\p{Co}\p{Zl}\p{Zp}]|(?![\t\n\r])\p{Cc}/gu

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter((file) => file && lstatSync(file, { throwIfNoEntry: false })?.isFile())

let found = 0

function report(text, location) {
  for (const [char] of text.matchAll(INVISIBLE)) {
    const codePoint = char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')
    console.error(`${location}: U+${codePoint}`)
    found++
  }
}

for (const file of files) {
  report(file, `${JSON.stringify(file)} (file name)`)
  readFileSync(file, 'utf8').split('\n').forEach((line, i) => report(line, `${file}:${i + 1}`))
}

if (found) {
  console.error(`Found ${found} invisible character(s). Use an escape such as \\u{E0100} if one is intended.`)
  process.exit(1)
}
console.log(`No invisible characters in ${files.length} files.`)
