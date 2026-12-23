import { expect, type Page, test } from '@playwright/test'

const square = (page: Page, name: string) => page.locator(`[data-square="${name}"]`)
const board = (page: Page) => page.getByTestId('tabuleiro')

async function tapMove(page: Page, from: string, to: string) {
  await square(page, from).click()
  await square(page, to).click()
}

async function setup(page: Page) {
  await page.route('https://api.chess.com/**', (r) => r.fulfill({ json: { chess_rapid: { last: { rating: 1045 } } }, headers: { 'access-control-allow-origin': '*' } }))
}

/** Vai direto ao último passo, pulando os outros. */
async function skipTo(page: Page, heading: string) {
  for (let i = 0; i < 20; i++) {
    if (await page.getByRole('heading', { name: heading, exact: true }).isVisible()) return
    const before = await page.getByText(/^Passo \d+ de \d+$/).innerText()
    await page.getByRole('button', { name: /^(Pular|Próximo passo)$/ }).click()
    await expect(page.getByText(before, { exact: true })).toBeHidden()
  }
}

test('sugere uma aula, corrige os lances e guarda o andamento', async ({ page }) => {
  await setup(page)
  await page.goto('/aulas')
  await expect(page.getByText('Estude agora: Peças penduradas.')).toBeVisible()
  await page.getByRole('link', { name: /Abertura Italiana/ }).click()
  await expect(page.getByRole('heading', { name: 'O que a Italiana quer' })).toBeVisible()
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Avançar lance' }).click()
  await expect(page.getByText('Bc4', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Próximo passo' }).click()

  await expect(page.getByRole('heading', { name: 'Monte a Italiana' })).toBeVisible()
  await tapMove(page, 'd2', 'd4')
  await expect(page.getByText('Bom lance, mas não o desta aula.')).toBeVisible()
  await tapMove(page, 'e2', 'e4')
  await expect(page.getByText('Desenvolva uma peça que já ataque alguma coisa.')).toBeVisible()
  await tapMove(page, 'g1', 'f3')
  await expect(page.getByText('Traga o bispo para a diagonal que aponta para f7.')).toBeVisible()
  await tapMove(page, 'f1', 'c4')
  await expect(page.getByText('Você completou este passo.')).toBeVisible()
  await page.getByRole('button', { name: 'Próximo passo' }).click()
  await page.getByRole('button', { name: 'Próximo passo' }).click()

  await tapMove(page, 'f3', 'g5')
  await expect(page.getByText('Esse lance falha.')).toBeVisible()
  await expect(page.getByText('Dxg5')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Passo 4 de 12')).toBeVisible()
  await page.goto('/aulas')
  await expect(page.getByText('Continue de onde parou: Abertura Italiana.')).toBeVisible()
})

test('joga contra o Stockfish dentro do navegador', async ({ page }) => {
  await setup(page)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/aulas/pecas-penduradas')
  await skipTo(page, 'Mantenha a peça a mais')
  await expect(page.getByText('Sua vez, de pretas.')).toBeVisible({ timeout: 20_000 })
  await tapMove(page, 'g5', 'g6')
  await expect(page.getByText('Lance 2 de 12')).toBeVisible({ timeout: 20_000 })
  await expect(board(page)).toHaveAttribute('data-fen', / b /)
  expect(errors).toEqual([])
})

test('avisa quando a vitória escapa e deixa refazer', async ({ page }) => {
  await setup(page)
  const drawn = '8/4k3/8/8/8/8/3KP3/8 b'
  await page.route('https://tablebase.lichess.ovh/**', (r) => {
    const fen = (new URL(r.request().url()).searchParams.get('fen') ?? '').replace(/_/g, ' ')
    const white = fen.includes(' w ')
    const reply = { uci: 'e7e6', category: 'win' }
    const json = fen.startsWith(drawn) ? { category: 'draw', moves: [] } : { category: white ? 'win' : 'loss', moves: white ? [] : [reply] }
    return r.fulfill({ json, headers: { 'access-control-allow-origin': '*' } })
  })
  await page.goto('/aulas/oposicao')
  await skipTo(page, 'Vença a defesa perfeita')
  await expect(page.getByText('Sua vez, de brancas.')).toBeVisible()
  await tapMove(page, 'e3', 'd2')
  await expect(page.getByText('Com esse lance, a vitória escapa.')).toBeVisible()
  await page.getByRole('button', { name: 'Refazer o lance' }).click()
  await expect(page.getByText('Sua vez, de brancas.')).toBeVisible()
  await tapMove(page, 'e3', 'e4')
  await expect(square(page, 'e6').locator('[data-piece="bK"]')).toBeVisible()
  await expect(page.getByText('Sua vez, de brancas.')).toBeVisible()
})

test('sem tablebase e sem motor, explica a falha e permite tentar de novo', async ({ page }) => {
  await setup(page)
  await page.route('https://tablebase.lichess.ovh/**', (r) => r.abort())
  await page.route('**/engine/**', (r) => r.abort())
  await page.goto('/aulas/oposicao')
  await skipTo(page, 'Vença a defesa perfeita')
  await expect(page.getByText('O adversário não respondeu.')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
})
