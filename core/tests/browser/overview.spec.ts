import { expect, test } from './fixtures.ts'

test('binds the overview and its portal to the graph and cleans up on remount', async ({ page }) => {
  await page.goto('/?scenario=overview')
  const overview = page.locator('.overview-host')
  await expect(overview).toBeVisible()
  await expect(overview).toHaveCSS('width', '240px')
  await expect(overview).toHaveCSS('height', '180px')
  await expect(overview.getByTestId('overview-action')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.__overviewTest?.initialized)).toBe(1)
  await expect(page.locator('.second-overview')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.__overviewTest?.secondOverview != null)).toBe(true)
  expect(await page.evaluate(() => {
    const state = window.__overviewTest!
    return {
      bound: state.overview?.graphComponent === state.graph,
      secondBound: state.secondOverview?.graphComponent === state.secondGraph,
      separateGraphs: state.graph !== state.secondGraph,
      graphOverlayContainsOverview: state.graph?.overlayPanel.contains(state.overview!.htmlElement),
      overviewOverlayContainsChild: state.overview?.overlayPanel.contains(document.querySelector('[data-testid="overview-action"]')),
    }
  })).toEqual({ bound: true, secondBound: true, separateGraphs: true, graphOverlayContainsOverview: true, overviewOverlayContainsChild: true })

  const viewport = overview.locator('.yfiles-overview-viewport-template')
  await expect(viewport).toHaveCount(1)
  const originalWidth = Number(await viewport.getAttribute('width'))
  const originalX = Number(await viewport.getAttribute('x'))
  await page.getByRole('button', { name: 'Zoom and pan' }).click()
  await expect.poll(async () => Number(await viewport.getAttribute('width'))).toBeLessThan(originalWidth * 0.6)
  await expect.poll(async () => Number(await viewport.getAttribute('x'))).not.toBe(originalX)

  await page.getByRole('button', { name: 'Unmount overview' }).click()
  await expect(overview).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.__overviewTest?.cleanedUp)).toBe(1)
  await expect.poll(() => page.evaluate(() => window.__overviewTest?.childCleanedUp)).toBe(1)
  await page.getByRole('button', { name: 'Mount overview' }).click()
  await expect(overview.getByTestId('overview-action')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.__overviewTest?.initialized)).toBe(2)
})