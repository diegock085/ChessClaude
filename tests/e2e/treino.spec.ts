import { readFile } from 'node:fs/promises'
import { expect, type Page, test } from '@playwright/test'

type Row = [string, string, string, number, number, string]

const mateIn2: Row = ['00sHx', 'q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17', 'e8d7 a2e6 d7d8 f7f8', 1050, 80, 'mate mateIn2 middlegame']
const promo: Row = ['promo', '8/1P1k4/8/8/8/8/8/K7 b - - 0 1', 'd7e7 b7b8q', 1050, 80, 'promotion endgame']

async function setup(page: Page, rows: Row[], stats: { status: number; body?: unknown } = { status: 200, body: { chess_rapid: { last: { rating: 1045 } } } }) {
  await page.route('https://api.chess.com/**', (r) => r.fulfill({ status: stats.status, json: stats.body ?? {}, headers: { 'access-control-allow-origin': '*' } }))
  await page.route('**/puzzles/manifest.json', (r) => r.fulfill({ json: { bands: [{ band: 1000, count: rows.length }], themes: {}, total: rows.length } }))
  await page.route('**/puzzles/1000.json', (r) => r.fulfill({ json: rows }))
}

const square = (page: Page, name: string) => page.locator(`[data-square="${name}"]`)
const board = (page: Page) => page.getByTestId('tabuleiro')

async function tapMove(page: Page, from: string, to: string) {
  await square(page, from).click()
  await square(page, to).click()
}

async function waitTurn(page: Page) {
  await expect(page.getByRole('button', { name: 'Ver solução' })).toBeEnabled()
}

async function dragMove(page: Page, from: string, to: string, pause = 0) {
  const a = (await square(page, from).boundingBox())!
  const b = (await square(page, to).boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  const steps = 8
  for (let i = 1; i <= steps; i++) {
    const at = (p: number, q: number, half: number) => p + ((q - p) * i) / steps + half
    await page.mouse.move(at(a.x, b.x, a.width / 2), at(a.y, b.y, a.height / 2))
    if (pause) await page.waitForTimeout(pause)
  }
  await page.mouse.up()
}

test('resolve tocando nas casas, e o rating sobe', async ({ page }) => {
  await setup(page, [mateIn2])
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Sua vez' })).toBeVisible()
  await page.getByRole('link', { name: 'Resolver este problema' }).click()
  await waitTurn(page)
  await tapMove(page, 'a2', 'e6')
  await expect(page.getByText('Certo. Continue.')).toBeVisible()
  await waitTurn(page)
  await tapMove(page, 'f7', 'f8')
  await expect(page.getByRole('heading', { name: 'Resolvido.' })).toBeVisible()
  await expect(page.getByTestId('rating')).toContainText('+')
  await expect(page.getByText('Df8#')).toBeVisible()
  await expect(page.getByText('Faltam 5 problemas para promover o peão de hoje.')).toBeVisible()
})

for (const [name, pause] of [['instantâneo', 0], ['em ritmo normal', 16]] as const) {
  test(`resolve com arraste ${name}`, async ({ page }) => {
    await setup(page, [mateIn2])
    await page.goto('/problemas/treino')
    await waitTurn(page)
    await dragMove(page, 'a2', 'e6', pause)
    await expect(page.getByText('Certo. Continue.')).toBeVisible()
    await waitTurn(page)
    await dragMove(page, 'f7', 'f8', pause)
    await expect(page.getByRole('heading', { name: 'Resolvido.' })).toBeVisible()
  })
}

test('soltar fora do tabuleiro ou em casa ilegal não conta como erro', async ({ page }) => {
  await setup(page, [mateIn2])
  await page.goto('/problemas/treino')
  await waitTurn(page)
  await dragMove(page, 'a2', 'a8')
  await expect(page.getByRole('heading', { name: 'Brancas jogam.' })).toBeVisible()
  await expect(page.getByText('Faltam 6 problemas')).toBeVisible()
})

test('promove escolhendo a peça', async ({ page }) => {
  await setup(page, [promo])
  await page.goto('/problemas/treino')
  await waitTurn(page)
  await tapMove(page, 'b7', 'b8')
  await page.getByRole('button', { name: 'Dama' }).click()
  await expect(page.getByRole('heading', { name: 'Resolvido.' })).toBeVisible()
})

test('erro volta na revisão no dia seguinte', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T20:00:00-03:00') })
  await setup(page, [mateIn2])
  await page.goto('/problemas/treino')
  await waitTurn(page)
  await tapMove(page, 'f7', 'g7')
  await expect(page.getByText('Não é esse. Procure outro lance.')).toBeVisible()
  await page.getByRole('button', { name: 'Ver solução' }).click()
  await expect(page.getByText('Guardado para revisar amanhã.')).toBeVisible()
  await expect(page.getByTestId('rating')).toContainText('−')
  await page.goto('/problemas')
  await expect(page.getByRole('link', { name: 'Revisão em dia' })).toBeVisible()
  await page.clock.setSystemTime(new Date('2026-12-24T07:00:00-03:00'))
  await page.goto('/problemas')
  await page.getByRole('link', { name: 'Revisar 1 erro' }).click()
  await waitTurn(page)
  await tapMove(page, 'a2', 'e6')
  await waitTurn(page)
  await tapMove(page, 'f7', 'f8')
  await expect(page.getByRole('heading', { name: 'Resolvido.' })).toBeVisible()
  await page.getByRole('button', { name: 'Continuar a revisão' }).click()
  await expect(page.getByRole('heading', { name: 'Revisão em dia' })).toBeVisible()
})

test('exporta, importa em outro aparelho e desfaz', async ({ page, browser, isMobile }) => {
  test.skip(isMobile, 'no iPhone a exportação usa a folha de compartilhamento do sistema')
  await setup(page, [mateIn2])
  await page.goto('/problemas/treino')
  await waitTurn(page)
  await page.getByRole('button', { name: 'Ver solução' }).click()
  await expect(page.getByText('Guardado para revisar amanhã.')).toBeVisible()
  await page.goto('/ajustes')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar backup' }).click()
  const path = await (await download).path()
  expect(JSON.parse(await readFile(path, 'utf8')).data.attempts).toHaveLength(1)

  const other = await (await browser.newContext()).newPage()
  await setup(other, [mateIn2])
  await other.goto('/ajustes')
  await other.getByLabel('Arquivo de backup').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(other.getByText('O arquivo não é um backup deste site ou está danificado.')).toBeVisible()
  await other.getByLabel('Arquivo de backup').setInputFiles(path)
  await expect(other.getByText('com 1 tentativa e 1 erro na revisão.')).toBeVisible()
  await other.getByRole('button', { name: 'Substituir meus dados' }).click()
  await expect(other.getByText('Backup importado.')).toBeVisible()
  await other.getByRole('button', { name: 'Desfazer importação' }).click()
  await expect(other.getByText('Os dados anteriores voltaram.')).toBeVisible()
})

test('chess.com fora do ar: explica e aceita rating manual', async ({ page }) => {
  await setup(page, [mateIn2], { status: 403 })
  await page.goto('/')
  await expect(page.getByText('O chess.com recusou a consulta.')).toBeVisible()
  await page.goto('/ajustes')
  await page.getByLabel('Rating rapid informado por você (opcional)').fill('1500')
  await page.getByRole('button', { name: 'Salvar ajustes' }).click()
  await expect(page.getByText('Ajustes salvos. Rapid: 1500.')).toBeVisible()
  await expect(page.getByText('Seu rating de problemas é 1600.')).toBeVisible()
})

test('aceita lance digitado em português', async ({ page, isMobile }) => {
  test.skip(isMobile, 'campo só no computador')
  await setup(page, [mateIn2])
  await page.goto('/problemas/treino')
  await waitTurn(page)
  await page.getByLabel('Digitar o lance').fill('Be6')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Certo. Continue.')).toBeVisible()
})

test('nenhuma tela rola para o lado, e o tabuleiro ocupa a largura do celular', async ({ page, isMobile }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await setup(page, [mateIn2])
  for (const path of ['/', '/problemas', '/problemas/treino', '/ajustes', '/licencas']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(scroll, path).toBeLessThanOrEqual(width!)
  }
  if (isMobile) {
    await page.goto('/problemas/treino')
    await waitTurn(page)
    expect((await board(page).boundingBox())!.width).toBe(page.viewportSize()!.width)
  }
  expect(errors).toEqual([])
})

test('o botão de avançar fica visível sem rolar', async ({ page }) => {
  await setup(page, [promo])
  await page.goto('/problemas/treino')
  await waitTurn(page)
  await tapMove(page, 'b7', 'b8')
  await page.getByRole('button', { name: 'Dama' }).click()
  const button = page.getByRole('button', { name: 'Próximo problema' })
  await expect(button).toBeEnabled()
  const box = (await button.boundingBox())!
  const nav = (await page.getByRole('navigation').boundingBox())!
  const limit = nav.y > box.y ? nav.y : page.viewportSize()!.height
  expect(box.y + box.height).toBeLessThanOrEqual(limit)
})

test('chess.com lento não trava a primeira visita, e o rapid corrige o ponto de partida', async ({ page }) => {
  await setup(page, [mateIn2])
  await page.route('https://api.chess.com/**', async (r) => {
    await new Promise((done) => setTimeout(done, 5000))
    await r.fulfill({ json: { chess_rapid: { last: { rating: 1500 } } }, headers: { 'access-control-allow-origin': '*' } })
  })
  await page.goto('/ajustes')
  await expect(page.getByText('Seu rating de problemas é 1200.')).toBeVisible({ timeout: 4500 })
  await expect(page.getByText('Seu rating de problemas é 1600.')).toBeVisible({ timeout: 8000 })
})

test('app aberto de um dia para o outro mostra a revisão do novo dia', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T20:00:00-03:00') })
  await setup(page, [mateIn2])
  await page.goto('/problemas/treino')
  await waitTurn(page)
  await page.getByRole('button', { name: 'Ver solução' }).click()
  await expect(page.getByText('Guardado para revisar amanhã.')).toBeVisible()
  await page.getByRole('link', { name: 'Início', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Resolver este problema' })).toBeVisible()
  // A prévia vem de um efeito: com ela na tela, a página já escuta a volta do app.
  await expect(board(page)).toBeVisible()
  await page.clock.setSystemTime(new Date('2026-12-24T07:00:00-03:00'))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByText('Rever 1 erro')).toBeVisible()
})

test('recomeçar a calibração pede confirmação', async ({ page }) => {
  await setup(page, [mateIn2])
  await page.goto('/ajustes')
  await page.getByRole('button', { name: 'Recomeçar calibração' }).click()
  await expect(page.getByText('Recomeçar a partir do seu rapid?')).toBeVisible()
  await page.getByRole('button', { name: 'Recomeçar', exact: true }).click()
  await expect(page.getByText('Calibração recomeçada em 1200.')).toBeVisible()
})

/** Conta os sons iniciados, sem depender de caixa de som. */
async function countSounds(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { sons: number }
    w.sons = 0
    for (const node of [OscillatorNode, AudioBufferSourceNode]) {
      const start = node.prototype.start
      node.prototype.start = function (...args: [number?]) {
        w.sons++
        return start.apply(this, args)
      }
    }
  })
  return () => page.evaluate(() => (window as unknown as { sons: number }).sons)
}

test('a opção de som fica salva', async ({ page }) => {
  await setup(page, [mateIn2])
  await page.goto('/ajustes')
  await expect(page.getByLabel('Sons do tabuleiro')).toBeChecked()
  await page.getByLabel('Sons do tabuleiro').uncheck()
  // A tela muda antes de o navegador terminar de gravar.
  await expect.poll(() => page.evaluate(() => new Promise((done) => {
    const open = indexedDB.open('treino-xadrez')
    open.onsuccess = () => {
      const query = open.result.transaction('settings').objectStore('settings').get('main')
      query.onsuccess = () => { open.result.close(); done(query.result?.sound) }
    }
  }))).toBe(false)
  await page.reload()
  await expect(page.getByLabel('Sons do tabuleiro')).not.toBeChecked()
})

test('os lances fazem som, e dá para desligar', async ({ page, isMobile }) => {
  test.skip(isMobile, 'o WebKit do Playwright no Windows não tem Web Audio')
  const sounds = await countSounds(page)
  await setup(page, [mateIn2])
  await page.goto('/problemas/treino')
  await waitTurn(page)
  await tapMove(page, 'a2', 'e6')
  await expect.poll(sounds).toBeGreaterThan(0)

  await page.goto('/ajustes')
  await page.getByLabel('Sons do tabuleiro').uncheck()
  await expect(page.getByLabel('Sons do tabuleiro')).not.toBeChecked()
  await page.reload()
  await expect(page.getByLabel('Sons do tabuleiro')).not.toBeChecked()
  await page.goto('/problemas/treino')
  await waitTurn(page)
  await tapMove(page, 'a2', 'e6')
  await expect(page.getByText('Certo. Continue.')).toBeVisible()
  await waitTurn(page)
  expect(await sounds()).toBe(0)
})

test('botão direito desenha setas e pinta casas', async ({ page, isMobile }) => {
  test.skip(isMobile, 'celular não tem botão direito')
  await setup(page, [mateIn2])
  await page.goto('/problemas/treino')
  await waitTurn(page)
  const arrows = board(page).locator('svg path[marker-end]')
  const rightDrag = async (from: string, to: string, release = true) => {
    const a = (await square(page, from).boundingBox())!
    const b = (await square(page, to).boundingBox())!
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await page.mouse.down({ button: 'right' })
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 })
    if (release) await page.mouse.up({ button: 'right' })
  }
  const fen = await board(page).getAttribute('data-fen')
  await rightDrag('a2', 'e6', false)
  await expect(arrows).toHaveCount(1)
  await page.mouse.up({ button: 'right' })
  await rightDrag('g1', 'f3')
  await expect(arrows).toHaveCount(2)
  await rightDrag('g1', 'f3')
  await expect(arrows).toHaveCount(1)
  await expect(board(page)).toHaveAttribute('data-fen', fen!)

  const painted = () => square(page, 'd5').evaluate((el) => [el, ...el.querySelectorAll('*')].some((e) => getComputedStyle(e).backgroundImage.includes('235, 97, 80')))
  await square(page, 'd5').click({ button: 'right' })
  await expect.poll(painted).toBe(true)
  await square(page, 'd5').click({ button: 'right' })
  await expect.poll(painted).toBe(false)
  await square(page, 'd5').click({ button: 'right' })
  await square(page, 'h1').click()
  await expect(arrows).toHaveCount(0)
  await expect.poll(painted).toBe(false)

  await rightDrag('a2', 'e6')
  await tapMove(page, 'a2', 'e6')
  await expect(arrows).toHaveCount(0)
})
