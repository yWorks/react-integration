import { expect, test } from './fixtures.ts'

function expectTransform(actual: string | number[] | null, expected: string | number[] | null): void {
  if (Array.isArray(actual) && Array.isArray(expected)) {
    expect(actual).toHaveLength(expected.length)
    actual.forEach((value, index) => expect(value).toBeCloseTo(expected[index], 5))
  } else {
    expect(actual).toBe(expected)
  }
}

for (const kind of ['svg', 'html'] as const) {
  test(`${kind} label renderer preserves visuals and updates React only when props change`, async ({
    page,
  }) => {
    await page.goto('/?scenario=label-style')
    const content = page.getByTestId(`probe-${kind}`)
    await expect(content).toHaveText('Initial')
    await expect(content).toHaveAttribute('data-category', 'first')
    await expect(content).toHaveAttribute('data-status', 'alpha')
    await expect
      .poll(() => page.evaluate((k) => window.__labelStyleTest.probes[k]?.mounts, kind))
      .toBe(1)
    expect(await page.evaluate((k) => window.__labelStyleTest.metadata(k), kind)).toEqual({
      clone: true,
      sameRenderer: true,
      sameComponent: true,
      sameProvider: true,
      size: [130, 35],
      defaultSize: [100, 50],
      providerArguments: true,
      labelProp: true,
      zoomProp: true,
    })
    const initial = await page.evaluate(
      (k) => ({
        renders: window.__labelStyleTest.probes[k]!.renders,
        geometry: window.__labelStyleTest.geometry(k),
      }),
      kind,
    )
    expectTransform(initial.geometry.actual, initial.geometry.expected)
    expect(initial.geometry.bounds[2]).toBeGreaterThan(0)
    expect(await page.evaluate((k) => window.__labelStyleTest.update(k, 'none'), kind)).toBe(true)
    expect(await page.evaluate((k) => window.__labelStyleTest.probes[k]!.renders, kind)).toBe(
      initial.renders,
    )

    expect(await page.evaluate((k) => window.__labelStyleTest.update(k, 'text'), kind)).toBe(true)
    expect(await page.evaluate((k) => window.__labelStyleTest.probes[k]!.label.text, kind)).toBe(
      'Updated',
    )
    await expect(content).toHaveText('Initial')
    expect(await page.evaluate((k) => window.__labelStyleTest.probes[k]!.renders, kind)).toBe(
      initial.renders,
    )

    expect(await page.evaluate((k) => window.__labelStyleTest.update(k, 'tag'), kind)).toBe(true)
    await expect(content).toHaveText('Updated')
    await expect(content).toHaveAttribute('data-category', 'second')
    const afterTag = await page.evaluate((k) => window.__labelStyleTest.probes[k]!.renders, kind)
    expect(afterTag).toBeGreaterThan(initial.renders)
    await page.getByTestId(`state-${kind}`).click()
    await expect(page.getByTestId(`state-${kind}`)).toHaveText('beta')
    expect(await page.evaluate((k) => window.__labelStyleTest.update(k, 'none'), kind)).toBe(true)
    await expect(content).toHaveAttribute('data-status', 'beta')
    const afterStatus = await page.evaluate((k) => window.__labelStyleTest.probes[k]!.renders, kind)
    expect(afterStatus).toBeGreaterThan(afterTag)

    expect(await page.evaluate((k) => window.__labelStyleTest.update(k, 'layout'), kind)).toBe(true)
    const moved = await page.evaluate(
      (k) => ({
        renders: window.__labelStyleTest.probes[k]!.renders,
        geometry: window.__labelStyleTest.geometry(k),
        mounts: window.__labelStyleTest.probes[k]!.mounts,
        cleanups: window.__labelStyleTest.probes[k]!.cleanups,
      }),
      kind,
    )
    expectTransform(moved.geometry.actual, moved.geometry.expected)
    expect(moved.geometry.actual).not.toEqual(initial.geometry.actual)
    expect(moved.geometry.bounds).not.toEqual(initial.geometry.bounds)
    expect(moved.renders).toBe(afterStatus)
    expect(moved.mounts).toBe(1)
    expect(moved.cleanups).toBe(0)
    await page.evaluate((k) => window.__labelStyleTest.disposeProbe(k), kind)
    await expect
      .poll(() => page.evaluate((k) => window.__labelStyleTest.probes[k]!.cleanups, kind))
      .toBe(1)
  })

  test(`${kind} graph-owned label unmounts its React root on removal`, async ({ page }) => {
    await page.goto('/?scenario=label-style')
    await expect(page.getByTestId(`live-${kind}`)).toHaveText(`Live ${kind}`)
    await expect
      .poll(() => page.evaluate((k) => window.__labelStyleTest.liveMounts[k], kind))
      .toBe(1)
    expect(await page.evaluate((k) => window.__labelStyleTest.liveCleanups[k], kind)).toBe(0)
    await page.getByTestId(`state-${kind}`).click()
    await expect(page.getByTestId(`state-${kind}`)).toHaveText('beta')
    await page.evaluate((k) => window.__labelStyleTest.updateLive(k), kind)
    await expect(page.getByTestId(`live-${kind}`)).toHaveText(`Updated live ${kind}`)
    await expect(page.getByTestId(`live-${kind}`)).toHaveAttribute('data-category', 'updated-live')
    await expect(page.getByTestId(`live-${kind}`)).toHaveAttribute('data-status', 'beta')
    await page.evaluate((k) => window.__labelStyleTest.remove(k), kind)
    await expect(page.getByTestId(`live-${kind}`)).toHaveCount(0)
    await expect
      .poll(() => page.evaluate((k) => window.__labelStyleTest.liveCleanups[k], kind))
      .toBe(1)
    const other: 'svg' | 'html' = kind === 'svg' ? 'html' : 'svg'
    await expect(page.getByTestId(`live-${other}`)).toHaveCount(1)
    expect(await page.evaluate((k) => window.__labelStyleTest.liveCleanups[k], other)).toBe(0)
  })
}
