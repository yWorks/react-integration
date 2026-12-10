import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

async function hoverWorld(page: Page, x: number, y: number): Promise<{ x: number; y: number }> {
  const point = await page.evaluate(({ x, y }) => window.__tooltipScenario.point(x, y), { x, y })
  await page.mouse.move(point.x, point.y)
  return point
}

async function ready(page: Page, query = ''): Promise<void> {
  await page.goto(`/?scenario=tooltip${query}`)
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario?.activeListeners)).toBe(1)
}

test('shows real item content at the pointer, updates it, and dismisses on background hover', async ({ page }) => {
  await ready(page)
  const point = await hoverWorld(page, 50, 50)
  const content = page.getByTestId('tooltip-content')
  await expect(content).toBeVisible()
  await expect(content).toHaveText('node-1')
  await expect(content).toHaveAttribute('data-tone', 'initial')
  await expect(content).toHaveAttribute('data-mode-matches', 'true')
  await expect(page.locator('.yfiles-react-tooltip-container')).toBeVisible()
  const box = await content.boundingBox()
  expect(box).not.toBeNull()
  expect(Math.abs(box!.x - point.x - 15)).toBeLessThan(12)
  expect(Math.abs(box!.y - point.y - 15)).toBeLessThan(12)

  await page.evaluate(() => window.__tooltipScenario.setTone('updated'))
  await expect(content).toHaveAttribute('data-tone', 'updated')
  await page.evaluate(() => window.__tooltipScenario.setReplacement(true))
  await expect(page.getByTestId('replacement-tooltip')).toBeVisible()
  await expect(content).toHaveText('node-1')
  expect(await page.evaluate(() => ({ adds: window.__tooltipScenario.adds, removes: window.__tooltipScenario.removes }))).toEqual({ adds: 1, removes: 0 })

  const previousQueries = await page.evaluate(() => window.__tooltipScenario.hoverQueries)
  await hoverWorld(page, 150, 200)
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.hoverQueries)).toBeGreaterThan(previousQueries)
  await expect(content).toBeHidden()
  expect(await page.evaluate(() => window.__tooltipScenario.lastHoverHandled)).toBe(false)

  await hoverWorld(page, 250, 50)
  await expect(content).toBeVisible()
  await expect(content).toHaveText('node-2')
  await expect(content).toHaveAttribute('data-tone', 'updated')
})

test('does not render without content or override an already handled item query', async ({ page }) => {
  await ready(page)
  await page.evaluate(() => window.__tooltipScenario.setEnabled(false))
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.activeListeners)).toBe(0)
  await hoverWorld(page, 50, 50)
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.itemQueries)).toBeGreaterThan(0)
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.hoverQueries)).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.__tooltipScenario.lastHoverHandled)).toBe(false)
  await expect(page.getByTestId('tooltip-content')).toHaveCount(0)

  await ready(page, '&handled=1')
  await hoverWorld(page, 50, 50)
  await expect(page.getByText('Already handled')).toBeVisible()
  expect(await page.evaluate(() => window.__tooltipScenario.lastItem)).toBe('node-1')
  await expect(page.getByTestId('tooltip-content')).toHaveCount(0)
  await expect(page.locator('.yfiles-react-tooltip-container')).toHaveCount(0)
})

test('keeps its listener across view detach and removes the portal and listener on unmount', async ({ page }) => {
  await ready(page)
  await hoverWorld(page, 50, 50)
  await expect(page.getByTestId('tooltip-content')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.mounts)).toBe(1)
  await page.evaluate(() => window.__tooltipScenario.setView(false))
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.graph!.htmlElement.isConnected)).toBe(false)
  expect(await page.evaluate(() => ({ adds: window.__tooltipScenario.adds, removes: window.__tooltipScenario.removes, active: window.__tooltipScenario.activeListeners }))).toEqual({ adds: 1, removes: 0, active: 1 })
  await page.evaluate(() => window.__tooltipScenario.setView(true))
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.graph!.htmlElement.isConnected)).toBe(true)
  await hoverWorld(page, 150, 200)
  await hoverWorld(page, 50, 50)
  await expect(page.getByTestId('tooltip-content')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.target?.isConnected)).toBe(true)
  const mounts = await page.evaluate(() => window.__tooltipScenario.mounts)
  await page.evaluate(() => window.__tooltipScenario.setMounted(false))
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.activeListeners)).toBe(0)
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.cleanups - window.__tooltipScenario.mounts)).toBe(0)
  expect(await page.evaluate(() => window.__tooltipScenario.cleanups)).toBeGreaterThanOrEqual(mounts)
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.target?.isConnected)).toBe(false)
  expect(await page.evaluate(() => window.__tooltipScenario.removes)).toBe(1)
  const previousQueries = await page.evaluate(() => window.__tooltipScenario.itemQueries)
  await hoverWorld(page, 150, 200)
  await hoverWorld(page, 50, 50)
  await expect.poll(() => page.evaluate(() => window.__tooltipScenario.itemQueries)).toBeGreaterThan(previousQueries)
  await expect(page.getByTestId('tooltip-content')).toHaveCount(0)
})