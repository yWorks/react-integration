import { expect, test as base, type Page } from '@playwright/test'

interface PageErrorFixture {
  expectNextPageError(message: RegExp): void
}

interface Fixtures {
  pageErrors: PageErrorFixture
  graphPage: Page
}

export const test = base.extend<Fixtures>({
  pageErrors: [
    async ({ page }, runFixture): Promise<void> => {
      const unexpectedErrors: string[] = []
      const expectedErrors: RegExp[] = []
      page.on('pageerror', (error) => {
        const expectedIndex = expectedErrors.findIndex((message) => message.test(error.message))
        if (expectedIndex >= 0) {
          expectedErrors.splice(expectedIndex, 1)
        } else {
          unexpectedErrors.push(error.message)
        }
      })

      await runFixture({
        expectNextPageError: (message) => expectedErrors.push(message),
      })

      expect(unexpectedErrors, 'Unexpected browser page errors').toEqual([])
      expect(expectedErrors, 'Expected browser page errors that did not occur').toEqual([])
    },
    { auto: true },
  ],
  graphPage: async ({ page }, runFixture): Promise<void> => {
    await page.goto('/')
    await expect(page.getByTestId('graph-status')).toHaveText('Graph ready')
    await runFixture(page)
  },
})

export { expect }
