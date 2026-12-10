import { expect, test } from './fixtures.ts'

test('shares the provider graph and restarts ready subscriptions on reattachment', async ({ page }) => {
  await page.goto('/?scenario=lifecycle')
  await expect(page.getByTestId('probe-sibling')).toHaveCount(1)
  await expect(page.getByTestId('probe-subscriber')).toHaveCount(1)
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.active.independent)).toBe(1)
  expect(await page.evaluate(() => {
    const { graphs, events } = window.__lifecycleTest
    return {
      siblingsShare: graphs.sibling === graphs.subscriber,
      independent: graphs.independent !== graphs.sibling,
      readyBeforeAttachment: events.some((event) => event.startsWith('sibling:ready')),
    }
  })).toEqual({ siblingsShare: true, independent: true, readyBeforeAttachment: false })

  await page.getByRole('button', { name: 'Toggle shared view' }).click()
  await expect(page.locator('.shared-view')).toBeVisible()
  await expect(page.locator('.shared-view')).toHaveCSS('width', '420px')
  await expect(page.locator('.shared-view')).toHaveCSS('height', '400px')
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.active.child)).toBe(1)
  expect(await page.evaluate(() => {
    const { graphs, events } = window.__lifecycleTest
    return {
      same: graphs.sibling === graphs.initialized && graphs.sibling === graphs.child,
      attached: document.querySelector('.shared-view')?.contains(graphs.sibling.htmlElement),
      initBeforeReady: events.indexOf('shared:init') < events.indexOf('sibling:ready:true'),
      active: [window.__lifecycleTest.active.sibling, window.__lifecycleTest.active.subscriber],
    }
  })).toEqual({ same: true, attached: true, initBeforeReady: true, active: [1, 1] })

  await page.getByRole('button', { name: 'Replace subscriber' }).click()
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.events.filter((event) => event === 'subscriber:ready:true').length)).toBe(2)
  expect(await page.evaluate(() => window.__lifecycleTest.events.filter((event) => event.startsWith('subscriber:')))).toEqual([
    'subscriber:ready:true', 'subscriber:cleanup', 'subscriber:ready:true',
  ])
  expect(await page.evaluate(() => window.__lifecycleTest.versions.subscriber)).toBe(1)
  await page.getByRole('button', { name: 'Toggle subscriber' }).click()
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.active.subscriber)).toBe(0)
  await page.getByRole('button', { name: 'Toggle shared view' }).click()
  await expect(page.locator('.shared-view')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.active.sibling)).toBe(0)
  expect(await page.evaluate(() => ({
    child: window.__lifecycleTest.active.child,
    independent: window.__lifecycleTest.active.independent,
    detached: !window.__lifecycleTest.graphs.sibling.htmlElement.isConnected,
  }))).toEqual({ child: 0, independent: 1, detached: true })

  await page.getByRole('button', { name: 'Toggle shared view' }).click()
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.active.sibling)).toBe(1)
  expect(await page.evaluate(() => {
    const { events, graphs, active } = window.__lifecycleTest
    return {
      initCount: events.filter((event) => event === 'shared:init').length,
      readyCount: events.filter((event) => event === 'sibling:ready:true').length,
      cleanupCount: events.filter((event) => event === 'sibling:cleanup').length,
      same: graphs.sibling === graphs.initialized && graphs.sibling === graphs.child,
      removedSubscriber: active.subscriber,
      independent: active.independent,
    }
  })).toEqual({ initCount: 1, readyCount: 2, cleanupCount: 1, same: true, removedSubscriber: 0, independent: 1 })
  await page.getByRole('button', { name: 'Unmount shared provider' }).click()
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.disposals.sibling)).toBe(1)
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.active.sibling)).toBe(0)
  await expect(page.locator('.independent-view')).toBeVisible()
})

test('balances StrictMode subscriptions and cleans up on provider unmount', async ({ page }) => {
  await page.goto('/?scenario=lifecycle')
  await expect(page.getByTestId('probe-strict')).toHaveCount(1)
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.active.strict)).toBe(1)
  await expect(page.locator('.strict-view')).toBeVisible()
  await page.getByRole('button', { name: 'Unmount strict provider' }).click()
  await expect(page.locator('.strict-view')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.active.strict)).toBe(0)
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.disposals.strict)).toBe(1)
  expect(await page.evaluate(() => {
    const events = window.__lifecycleTest.events
    return {
      ready: events.filter((event) => event === 'strict:ready:true').length,
      cleanup: events.filter((event) => event === 'strict:cleanup').length,
      independent: window.__lifecycleTest.active.independent,
    }
  })).toEqual({ ready: expect.any(Number), cleanup: expect.any(Number), independent: 1 })
  const counts = await page.evaluate(() => window.__lifecycleTest.events.filter((event) => event.startsWith('strict:')))
  expect(counts.filter((event) => event === 'strict:ready:true').length).toBeGreaterThan(0)
  expect(counts.filter((event) => event === 'strict:ready:true').length).toBe(counts.filter((event) => event === 'strict:cleanup').length)
})

test('reports missing provider and duplicate view attachment through error boundaries', async ({ page }) => {
  await page.goto('/?scenario=lifecycle')
  await page.getByRole('button', { name: 'Trigger missing provider' }).click()
  await expect(page.getByTestId('missing-error')).toContainText('No GraphComponent found in context')
  await page.getByRole('button', { name: 'Trigger missing overview provider' }).click()
  await expect(page.getByTestId('missing-overview-error')).toContainText('No GraphComponent found in context')
  await page.getByRole('button', { name: 'Trigger duplicate attachment' }).click()
  await expect(page.getByTestId('duplicate-error')).toContainText('Only one GraphView can be attached')
  await expect(page.locator('.independent-view')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.__lifecycleTest.active.independent)).toBe(1)
})

test('rolls back lifecycle errors, recovers, and disposes idempotently', async ({ page }) => {
  await page.goto('/?scenario=lifecycle')
  await expect(page.getByTestId('probe-sibling')).toHaveCount(1)
  const result = await page.evaluate(() => window.__lifecycleTest.runEdgeCases())
  expect(result).toEqual({
    attachError: 'ready failure',
    rolledBack: true,
    duplicateError: 'Only one GraphView can be attached to a GraphComponent at a time.',
    wrongHostPreserved: true,
    immediateError: 'immediate failure',
    events: ['init', 'ready', 'cleanup', 'ready', 'cleanup'],
    cleanupError: 'GraphComponent detach cleanup failed.',
    cleanupContinued: true,
    detachedAfterCleanupError: true,
    disposedDetached: true,
    attachDisposed: 'Cannot attach a disposed GraphComponent.',
    subscribeDisposed: 'Cannot subscribe to a disposed GraphComponent.',
    initError: 'init failure',
    initRolledBack: true,
    initNotRetried: true,
    disposeError: 'GraphComponent disposal failed.',
    disposeCleanedOthers: true,
    disposeErrorDetached: true,
    disposeAgain: 'NO ERROR',
    subscribeAfterFailedDispose: 'Cannot subscribe to a disposed GraphComponent.',
  })
})