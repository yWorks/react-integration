import { expect, test } from './fixtures.ts'

test('exports the documented runtime APIs from the public package entry point', async ({
  graphPage,
}) => {
  const entryPath = new URL('../../index.ts', import.meta.url).pathname.replace(/^\/+/, '')
  const exports = await graphPage.evaluate(async (url) => {
    const integration = await import(/* @vite-ignore */ url)
    return Object.keys(integration).sort()
  }, `/@fs/${entryPath}`)

  expect(exports).toEqual(
    [
      'ContextMenu',
      'GraphComponentProvider',
      'GraphOverview',
      'GraphView',
      'HtmlComponentLabelStyle',
      'HtmlComponentNodeStyle',
      'SvgComponentLabelStyle',
      'SvgComponentNodeStyle',
      'SvgText',
      'ToolTip',
      'useGraphComponent',
      'useGraphComponentReady',
      'usePropsProvider',
    ].sort(),
  )
})