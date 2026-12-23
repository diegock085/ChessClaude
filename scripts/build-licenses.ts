import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises'

interface LockEntry { version?: string; dev?: boolean; optional?: boolean; license?: string }

/** Reúne os textos de licença das bibliotecas que vão para o navegador ou para o build. */
const lock = JSON.parse(await readFile('package-lock.json', 'utf8')) as { packages: Record<string, LockEntry> }
const sections: string[] = []
for (const [path, entry] of Object.entries(lock.packages)) {
  if (!path || entry.dev || entry.optional) continue
  const files = await readdir(path)
  const name = files.find((f) => /^(licen[cs]e|copying)/i.test(f))
  const text = name ? await readFile(`${path}/${name}`, 'utf8') : 'Texto de licença não incluído no pacote.'
  sections.push(`${path.replace(/^.*node_modules\//, '')} ${entry.version} (${entry.license ?? 'ver texto'})\n\n${text.trim()}`)
}
await writeFile('public/licencas-terceiros.txt', `${sections.join(`\n\n${'='.repeat(72)}\n\n`)}\n`)
await copyFile('LICENSE', 'public/LICENSE.txt')
console.log(`${sections.length} licenças reunidas`)
