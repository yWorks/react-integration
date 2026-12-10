import { expect, test } from './fixtures.ts'

test('renders a real GraphView and yFiles graph', async ({ graphPage }) => {
  const host = graphPage.getByTestId('graph-host')

  await expect(host).toBeVisible()
  await expect(graphPage.getByTestId('graph-node-count')).toHaveText('1')
  await expect(host.locator('.yfiles-graph-component-wrapper')).toHaveClass(/graph-host-element/)
  await expect(host.locator('.yfiles-graph-component-wrapper svg')).toBeVisible()

  const graphNodeCount = await graphPage.evaluate(
    () => window.__yfilesReactTestBridge?.graphComponent?.graph.nodes.size ?? 0,
  )
  expect(graphNodeCount).toBe(1)
})
