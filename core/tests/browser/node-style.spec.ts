import { expect, test } from './fixtures.ts'

for (const kind of ['svg', 'html'] as const) {
  test(`${kind} node renders props, native geometry, updates and disposes`, async ({ page }) => {
    await page.goto('/?scenario=node-style')
    const node = page.getByTestId(`node-${kind}`)
    await expect(node).toHaveText(`${kind}:initial`)
    await expect(node).toHaveAttribute('data-node', 'true')
    await expect.poll(async () => Number(await node.getAttribute('data-zoom'))).toBeCloseTo(
      await page.evaluate(() => window.__nodeStyleTest.graph!.zoom), 5,
    )
    expect(await page.evaluate((k) => window.__nodeStyleTest.providerArguments[k], kind)).toBe(0)
    await expect(node).toHaveAttribute('data-status', 'initial')
    await expect(node).toHaveAttribute('data-width', '100')
    await expect(node).toHaveAttribute('data-height', '60')
    await expect.poll(() => page.evaluate((k) => window.__nodeStyleTest.mounts[k], kind)).toBe(1)

    const x = kind === 'svg' ? 20 : 200
    expect(await page.evaluate((k) => window.__nodeStyleTest.geometry(k), kind)).toEqual({
      bounds: [x, 30, 100, 60], inside: true, outside: false,
      intersection: [x, 60], visible: true, invisible: false, noLookup: true,
      cloneDistinct: true, cloneType: true, cloneRenderer: true, cloneComponent: true, cloneProvider: true,
    })

    const element = await node.elementHandle()
    expect(element).not.toBeNull()
    const parent = await node.evaluateHandle((el) => el.parentElement)
    if (kind === 'svg') {
      expect(await node.evaluate((el) => {
        const group = el.parentElement as unknown as SVGGElement
        const matrix = group.transform.baseVal.getItem(0).matrix
        return { tag: group.tagName.toLowerCase(), x: matrix?.e, y: matrix?.f }
      })).toEqual({ tag: 'g', x, y: 30 })
      await expect(node.locator('rect')).toHaveAttribute('width', '100')
    } else {
      expect(await node.evaluate((el) => {
        const root = el.parentElement as HTMLElement
        return { tag: root.tagName.toLowerCase(), left: root.style.left, top: root.style.top, width: root.style.width, height: root.style.height }
      })).toEqual({ tag: 'div', left: `${x}px`, top: '30px', width: '100px', height: '60px' })
    }

    await page.evaluate((k) => window.__nodeStyleTest.updateGraph(k, 'layout'), kind)
    await expect.poll(() => node.evaluate((el) => {
      const root = el.parentElement!
      if (root instanceof SVGElement) {
        const matrix = (root as unknown as SVGGElement).transform.baseVal.getItem(0).matrix
        return [matrix?.e, matrix?.f]
      }
      return [(root as HTMLElement).style.left, (root as HTMLElement).style.top, (root as HTMLElement).style.width, (root as HTMLElement).style.height]
    })).toEqual(kind === 'svg' ? [50, 70] : ['230px', '70px', '120px', '80px'])

    await page.evaluate((k) => window.__nodeStyleTest.updateGraph(k, 'tag'), kind)
    await expect(node).toHaveText(`${kind}:updated`)
    await expect(node).toHaveAttribute('data-width', '120')
    await expect(node).toHaveAttribute('data-height', '80')
    await page.evaluate((k) => window.__nodeStyleTest.updateGraph(k, 'state'), kind)
    await expect(node).toHaveAttribute('data-status', 'updated')
    expect(await node.evaluate((el, original) => el === original, element)).toBe(true)
    expect(await node.evaluate((el, original) => el.parentElement === original, parent)).toBe(true)
    const zoom = await page.evaluate(() => {
      const graph = window.__nodeStyleTest.graph!
      graph.zoom *= 1.2
      return graph.zoom
    })
    await expect.poll(async () => Number(await node.getAttribute('data-zoom'))).toBeCloseTo(zoom, 5)

    await page.evaluate((k) => window.__nodeStyleTest.updateGraph(k, 'remove'), kind)
    await expect(node).toHaveCount(0)
    await expect.poll(() => page.evaluate((k) => window.__nodeStyleTest.cleanups[k] ?? 0, kind)).toBe(1)
    await parent.dispose()
    await element?.dispose()
  })

  test(`${kind} reuses a visual without rerendering equal shallow props`, async ({ page }) => {
    await page.goto('/?scenario=node-style')
    await expect(page.getByTestId(`node-${kind}`)).toHaveText(`${kind}:initial`)
    await page.evaluate((k) => window.__nodeStyleTest.createProbe(k), kind)
    const key = `probe-${kind}`
    await expect.poll(() => page.evaluate((k) => window.__nodeStyleTest.mounts[k] ?? 0, key)).toBe(1)
    const initial = await page.evaluate((k) => window.__nodeStyleTest.renders[k], key)
    expect(await page.evaluate((k) => window.__nodeStyleTest.updateProbe(k, 'same'), kind)).toBe(true)
    expect(await page.evaluate((k) => window.__nodeStyleTest.updateProbe(k, 'layout'), kind)).toBe(true)
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    expect(await page.evaluate((k) => window.__nodeStyleTest.renders[k], key)).toBe(initial)
    expect(await page.evaluate((k) => {
      const visual = window.__nodeStyleTest.probes[k]!.visual
      if ('svgElement' in visual) {
        const matrix = visual.svgElement.transform.baseVal.getItem(0).matrix
        return [matrix?.e, matrix?.f]
      }
      return [visual.element.style.left, visual.element.style.top, visual.element.style.width, visual.element.style.height]
    }, kind)).toEqual(kind === 'svg' ? [12, 14] : ['12px', '14px', '70px', '50px'])
    expect(await page.evaluate((k) => window.__nodeStyleTest.updateProbe(k, 'tag'), kind)).toBe(true)
    await expect.poll(() => page.evaluate((k) => window.__nodeStyleTest.renders[k], key)).toBeGreaterThan(initial)
    const afterTag = await page.evaluate((k) => window.__nodeStyleTest.renders[k], key)
    expect(await page.evaluate((k) => window.__nodeStyleTest.updateProbe(k, 'state'), kind)).toBe(true)
    await expect.poll(() => page.evaluate((k) => window.__nodeStyleTest.renders[k], key)).toBeGreaterThan(afterTag)
    await page.evaluate((k) => window.__nodeStyleTest.disposeProbe(k), kind)
    await expect.poll(() => page.evaluate((k) => window.__nodeStyleTest.cleanups[k] ?? 0, key)).toBe(1)
  })
}