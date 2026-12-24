import { expect, type Page, test } from '@playwright/test'

const line = '8/1P1k4/8/8/8/8/8/K7 b - - 0 1'
const rows = Array.from({ length: 30 }, (_, i) => [`p${i}`, line, 'd7e7 b7b8q', 850, 80, 'promotion endgame'])

async function setup(page: Page) {
  await page.route('https://api.chess.com/**', (r) => r.fulfill({ json: { chess_rapid: { last: { rating: 1045 } } }, headers: { 'access-control-allow-origin': '*' } }))
  await page.route('**/puzzles/manifest.json', (r) => r.fulfill({ json: { bands: [{ band: 800, count: 30 }], themes: {}, total: 30 } }))
  await page.route('**/puzzles/800.json', (r) => r.fulfill({ json: rows }))
  await page.goto('/problemas')
  await page.getByRole('link', { name: 'Contra o relógio' }).click()
}

const square = (page: Page, name: string) => page.locator(`[data-square="${name}"]`)
async function play(page: Page, right: boolean) {
  await expect(page.getByRole('heading', { name: 'Brancas jogam.' })).toBeVisible()
  await expect(square(page, 'e7').locator('svg')).toBeVisible()
  await square(page, right ? 'b7' : 'a1').click()
  await square(page, right ? 'b8' : 'a2').click()
  if (right) await page.getByRole('button', { name: 'Dama' }).click()
}

test('terceiro erro encerra, salva o recorde e manda os erros para a revisão', async ({ page }) => {
  await setup(page)
  await expect(page.getByText('Sem recorde ainda')).toHaveCount(2)
  await page.getByRole('button', { name: 'Jogar 3 minutos' }).click()
  await play(page, true)
  await expect(page.getByText('1 resolvido', { exact: false })).toBeVisible()
  for (const n of [1, 2]) {
    await play(page, false)
    await expect(page.getByText(`${n} de 3 erros`)).toBeVisible()
  }
  await play(page, false)
  await expect(page.getByRole('heading', { name: '1 problema resolvido' })).toBeVisible()
  await expect(page.getByText('Novo recorde de 3 minutos.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Recorde: 1')).toBeVisible()
  const cards = await page.evaluate(() => new Promise<number>((done) => {
    const open = indexedDB.open('treino-xadrez')
    open.onsuccess = () => {
      const q = open.result.transaction('reviewCards').objectStore('reviewCards').count()
      q.onsuccess = () => done(q.result)
    }
  }))
  expect(cards).toBe(3)
})

test('o tempo corre com o app em segundo plano; parar antes não vale recorde', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-24T19:00:00-03:00') })
  await setup(page)
  await page.getByRole('button', { name: 'Jogar 5 minutos' }).click()
  await expect(page.getByRole('timer')).toHaveText(/^(5:00|4:5\d)$/)
  await play(page, true)
  await expect(page.getByText('1 resolvido', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Parar' }).click()
  await expect(page.getByText('Sem recorde ainda')).toHaveCount(2)

  await page.getByRole('button', { name: 'Jogar 3 minutos' }).click()
  await expect(page.getByRole('timer')).toBeVisible()
  const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
  expect(scroll).toBeLessThanOrEqual(width!)
  await page.clock.setSystemTime(new Date('2026-12-24T19:30:00-03:00'))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByRole('heading', { name: '0 problemas resolvidos' })).toBeVisible()
  await expect(page.getByText('O tempo acabou.')).toBeVisible()
  await expect(page.getByText('Novo recorde')).toBeHidden()
})
