import { expect, type Page, test } from '@playwright/test'

const API = 'https://api.chess.com/pub/player/danheuris'
const headers = { 'access-control-allow-origin': '*' }
/** As brancas deixam passar o mate do pastor (Dxf7) e jogam d3. */
const PGN = '[Event "x"]\n\n1. e4 {[%clk 0:09:58]} 1... e5 2. Bc4 Nc6 3. Qh5 Nf6 4. d3 Nxh5 0-1'

async function setup(page: Page, total = 1) {
  const games = Array.from({ length: total }, (_, i) => ({
    uuid: `g${i}`, url: `https://www.chess.com/game/live/${i}`, pgn: PGN, end_time: Date.UTC(2026, 11, 1 + i, 15) / 1000,
    time_class: 'rapid', rules: 'chess',
    white: { username: 'danheuris', rating: 1040, result: 'resigned' }, black: { username: 'x', rating: 1000, result: 'win' },
  }))
  await page.route('https://api.chess.com/**', (r) => r.fulfill({ json: { chess_rapid: { last: { rating: 1045 } } }, headers }))
  await page.route(`${API}/games/archives`, (r) => r.fulfill({ json: { archives: [`${API}/games/2026/12`] }, headers }))
  await page.route(`${API}/games/2026/12`, (r) => r.fulfill({ json: { games }, headers }))
  await page.goto('/problemas')
  await page.getByRole('link', { name: 'Minhas partidas' }).click()
}
const square = (page: Page, name: string) => page.locator(`[data-square="${name}"]`)

test('o erro grave vira problema, entra no treino do dia e vai para a revisão', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Analisar agora' }).click()
  await expect(page.getByText('1 partida analisada, 1 erro encontrado')).toBeVisible({ timeout: 40_000 })
  const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
  expect(scroll).toBeLessThanOrEqual(width!)

  await page.goto('/treino')
  await expect(page.getByText('De uma partida sua')).toBeVisible()

  await page.goto('/problemas/partidas')
  await expect(page.getByText('Você jogou d3')).toBeVisible()
  await page.getByRole('link', { name: 'Resolver 1 erro novo' }).click()
  await expect(page.getByRole('button', { name: 'Ver solução' })).toBeEnabled()
  await square(page, 'h5').click()
  await square(page, 'f7').click()
  await expect(page.getByText('Na partida, você jogou d3.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver a partida no chess.com' })).toHaveAttribute('href', 'https://www.chess.com/game/live/0')
  await expect(page.getByTestId('rating')).toBeHidden()
  const source = () => page.evaluate(() => new Promise<string[]>((done) => {
    const open = indexedDB.open('treino-xadrez')
    open.onsuccess = () => {
      const q = open.result.transaction('reviewCards').objectStore('reviewCards').getAll()
      q.onsuccess = () => done(q.result.map((c: { source: string }) => c.source))
    }
  }))
  await expect.poll(source).toEqual(['partida'])

  await page.goto('/problemas/partidas')
  await expect(page.getByText('já tentado')).toBeVisible()
  await expect(page.getByText('Todas as partidas foram analisadas.')).toBeVisible()
})

test('dá para pausar e retomar de onde parou', async ({ page }) => {
  await setup(page, 3)
  await page.getByRole('button', { name: 'Analisar agora' }).click()
  await page.getByRole('button', { name: 'Pausar' }).click()
  await expect(page.getByText('Análise pausada.')).toBeVisible({ timeout: 40_000 })
  await page.getByRole('button', { name: 'Analisar agora' }).click()
  await expect(page.getByText('Análise terminada.')).toBeVisible({ timeout: 40_000 })
  await expect(page.getByRole('heading', { name: 'Erros encontrados: 3' })).toBeVisible()
})
