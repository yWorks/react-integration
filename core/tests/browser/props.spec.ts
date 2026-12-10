import { expect, test } from './fixtures.ts'

test('invalidates and updates component props without changing the provider or node tag', async ({ page }) => {
  await page.goto('/?scenario=props')
  const node = page.getByTestId('props-node')
  await expect(node).toHaveText('unchanged: alpha')
  const initialInvalidations = await page.evaluate(() => window.__propsTest.invalidations)
  expect(initialInvalidations).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Update props' }).click()
  await expect(node).toHaveText('unchanged: beta')
  await expect.poll(() => page.evaluate(() => window.__propsTest.invalidations)).toBeGreaterThan(initialInvalidations)
  expect(await page.evaluate(() => ({
    stable: window.__propsTest.provider === window.__propsTest.firstProvider,
    sameTag: window.__propsTest.node?.tag === window.__propsTest.tag,
    tag: window.__propsTest.node?.tag.name,
  }))).toEqual({ stable: true, sameTag: true, tag: 'unchanged' })
})