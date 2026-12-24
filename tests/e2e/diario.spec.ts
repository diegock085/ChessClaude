import { expect, type Page, test } from '@playwright/test'

const row = ['00sHx', 'q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17', 'e8d7 a2e6 d7d8 f7f8', 1050, 80, 'mate mateIn2 middlegame']
const API = 'https://api.chess.com/pub/player/danheuris'

async function setup(page: Page) {
  const headers = { 'access-control-allow-origin': '*' }
  const game = (day: number, rating: number, extra = {}) => ({
    uuid: `g${day}`, url: 'https://www.chess.com/game/live/1', pgn: '1. e4 e5 1-0',
    end_time: Date.UTC(2026, 11, day, 15) / 1000, time_class: 'rapid', rules: 'chess',
    eco: 'https://www.chess.com/openings/Italian-Game-4.d3',
    white: { username: 'danheuris', rating, result: 'win' }, black: { username: 'x', rating: 1000, result: 'resigned' }, ...extra,
  })
  await page.route('https://api.chess.com/**', (r) => r.fulfill({ json: { chess_rapid: { last: { rating: 1045 } } }, headers }))
  await page.route(`${API}/games/archives`, (r) => r.fulfill({ json: { archives: [`${API}/games/2026/12`] }, headers }))
  await page.route(`${API}/games/2026/12`, (r) => r.fulfill({ json: { games: [game(1, 1000), game(3, 1030), game(9, 1045), game(9, 700, { time_class: 'bullet' })] }, headers }))
  await page.route('**/puzzles/manifest.json', (r) => r.fulfill({ json: { bands: [{ band: 1000, count: 1 }], themes: {}, total: 1 } }))
  await page.route('**/puzzles/1000.json', (r) => r.fulfill({ json: [row] }))
}

const square = (page: Page, name: string) => page.locator(`[data-square="${name}"]`)
async function solve(page: Page) {
  for (const [from, to] of [['a2', 'e6'], ['f7', 'f8']] as const) {
    await expect(page.getByRole('button', { name: 'Ver solução' })).toBeEnabled()
    await square(page, from).click()
    await square(page, to).click()
  }
  await expect(page.getByRole('heading', { name: 'Resolvido.' })).toBeVisible()
}

/** Passa o tempo com alguém usando a página. */
async function train(page: Page, minutes: number) {
  for (let i = 0; i < minutes; i++) {
    await page.evaluate(() => window.dispatchEvent(new Event('pointermove')))
    await page.clock.runFor(60_000)
  }
}

test('treino de 15 minutos de ponta a ponta, com interrupção, conta para a sequência', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T20:00:00-03:00') })
  await setup(page)
  // Na véspera, um erro entra na revisão.
  await page.goto('/problemas/treino')
  await expect(page.getByRole('button', { name: 'Ver solução' })).toBeEnabled()
  await page.getByRole('button', { name: 'Ver solução' }).click()
  await expect(page.getByText('Guardado para revisar amanhã.')).toBeVisible()

  await page.clock.setSystemTime(new Date('2026-12-24T19:00:00-03:00'))
  await page.goto('/')
  await expect(page.getByText('Rever 1 erro')).toBeVisible()
  await page.getByRole('link', { name: 'Começar o treino' }).click()
  const strip = page.getByRole('list', { name: 'Blocos do treino' })
  const current = strip.locator('[aria-current=step]')
  await expect(current).toContainText('Revisão')
  await solve(page)
  await train(page, 1)
  // A fila acabou com 2 minutos de sobra: eles vão para os problemas.
  await page.getByRole('button', { name: 'Continuar a revisão' }).click()
  await expect(current).toContainText(/Problemas (9|10) min/)

  await train(page, 4)
  await expect(current).toContainText(/Problemas [56] min/)
  await page.goto('/')
  await page.getByRole('link', { name: 'Continuar o treino' }).click()
  await expect(current).toContainText(/Problemas [56] min/)
  await train(page, 6)
  // O tempo acabou, mas o problema em curso continua na tela.
  await expect(current).toContainText('Problemas')
  await solve(page)
  await page.getByRole('button', { name: 'Próximo problema' }).click()

  await expect(current).toContainText('Aula 5 min')
  await expect(page.getByText(/^Passo 1 de \d+$/)).toBeVisible()
  await train(page, 4)
  await expect(page.getByText('Treino do dia completo.')).toBeHidden()
  await train(page, 1)
  await train(page, 1)
  await expect(page.getByText('Treino do dia completo.')).toBeVisible()
  await expect(page.getByText(/^Passo 1 de \d+$/)).toBeVisible()
  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.getByRole('heading', { name: 'Treino completo' })).toBeVisible()
  await expect(page.getByRole('img', { name: '1 treino completo nos últimos 7 dias' })).toBeVisible()

  await page.getByRole('link', { name: 'Ver o progresso' }).click()
  await expect(page.getByRole('heading', { name: '1 dia de sequência' })).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Feito por hoje' })).toBeVisible()
})

test('página aberta sem ninguém usando não conta tempo', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-24T19:00:00-03:00') })
  await setup(page)
  await page.goto('/treino')
  const current = page.getByRole('list', { name: 'Blocos do treino' }).locator('[aria-current=step]')
  await expect(current).toContainText('Problemas 10 min')
  await page.clock.runFor(20 * 60_000)
  await expect(current).toContainText(/Problemas [89] min/)
})

test('progresso mostra partidas, aberturas e conquistas, sem rolar para o lado', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-24T19:00:00-03:00') })
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await setup(page)
  await page.goto('/progresso')
  await expect(page.getByText('3 partidas. Melhor rating ao fim de um dia: 1045.')).toBeVisible()
  const chart = page.getByRole('img', { name: /Rating rapid no chess.com: de 1000/ })
  await chart.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('p[aria-live]').filter({ hasText: '1030' })).toBeAttached()
  await expect(page.getByRole('row', { name: 'Italiana 3 100%' })).toBeVisible()
  await page.getByRole('button', { name: 'Blitz' }).click()
  await expect(page.getByText('Nenhuma partida blitz encontrada.')).toBeVisible()
  await expect(page.getByText('0 de 30')).toBeVisible()
  for (const path of ['/progresso', '/treino']) {
    await page.goto(path)
    const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(scroll, path).toBeLessThanOrEqual(width!)
  }
  expect(errors).toEqual([])
})
