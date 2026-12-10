import type { Locator } from '@playwright/test'
import { expect, test } from './fixtures.ts'

async function metrics(locator: Locator): Promise<{
  x: number
  y: number
  width: number
  height: number
  length: number
  lines: { text: string; length: number }[]
}> {
  return locator.locator('text').evaluate((element) => {
    const text = element as SVGTextElement
    const box = text.getBBox()
    return {
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
      length: text.getComputedTextLength(),
      lines: Array.from(text.querySelectorAll('tspan'), (line) => ({
        text: line.textContent ?? '',
        length: line.getComputedTextLength(),
      })),
    }
  })
}

test.beforeEach(async ({ page }) => {
  await page.goto('/?scenario=svg-text')
  await expect(page.getByTestId('unbounded').locator('text')).toContainText('Alpha')
})

test('wraps within bounds while unconstrained text stays on one line', async ({ page }) => {
  const unbounded = await metrics(page.getByTestId('unbounded'))
  const wrapped = await metrics(page.getByTestId('wrapped'))
  expect(unbounded.length).toBeGreaterThan(100)
  expect(unbounded.width).toBeGreaterThan(100)
  expect(unbounded.height).toBeGreaterThan(0)
  expect(wrapped.lines.length).toBeGreaterThan(1)
  expect(wrapped.lines.map((line) => line.text).join(' ').replace(/\s+/g, ' ').trim())
    .toBe('Alpha beta gamma delta epsilon zeta eta theta')
  expect(wrapped.lines.every((line) => line.length <= 102)).toBe(true)
  expect(wrapped.width).toBeLessThanOrEqual(102)
  expect(wrapped.height).toBeGreaterThan(unbounded.height * 2)
  expect(wrapped.height).toBeLessThanOrEqual(182)
  const limited = await metrics(page.getByTestId('height-limited'))
  expect(limited.lines.length).toBeGreaterThan(0)
  expect(limited.lines.length).toBeLessThan(wrapped.lines.length)
  expect(limited.height).toBeLessThan(wrapped.height)
  expect(limited.height).toBeLessThanOrEqual(42)
  const spaced = await metrics(page.getByTestId('spaced'))
  expect(spaced.lines.length).toBe(wrapped.lines.length)
  expect(spaced.height).toBeGreaterThan(wrapped.height + 5)
})

test('clips overflowing text with separate correctly positioned clip paths', async ({ page }) => {
  const clipped = page.getByTestId('clipped')
  const centered = page.getByTestId('clipped-center')
  await expect(clipped.locator('text')).toContainText('clipping rectangle')
  expect((await metrics(clipped)).length).toBeGreaterThan(80)
  const clips = await Promise.all([clipped, centered].map((container) => container.evaluate((group) => {
    const text = group.querySelector('text')!
    const clip = group.querySelector('clipPath')!
    const rect = clip.querySelector('rect')!
    return {
      id: clip.id,
      reference: text.getAttribute('clip-path'),
      x: Number(rect.getAttribute('x')),
      width: Number(rect.getAttribute('width')),
      height: Number(rect.getAttribute('height')),
    }
  })))
  expect(clips[0].id).not.toBe(clips[1].id)
  for (const clip of clips) {
    expect(clip.id).not.toBe('')
    expect(clip.reference).toBe(`url(#${clip.id})`)
  }
  expect(clips[0]).toMatchObject({ x: 0, width: 80, height: 30 })
  expect(clips[1]).toMatchObject({ x: -60, width: 120, height: 36 })
  await expect(centered.locator('g').first()).toHaveAttribute('transform', 'scale(2)')
  await expect(centered.locator('g').nth(1)).toHaveAttribute('transform', 'translate(8 12)')
  await expect(centered.locator('text')).toHaveAttribute('fill', '#336699')
  await expect(centered.locator('text')).toHaveAttribute('opacity', '0.75')
})

test('positions and anchors text at the requested alignment', async ({ page }) => {
  const start = page.getByTestId('start')
  const center = page.getByTestId('center')
  const end = page.getByTestId('end')
  for (const [container, anchor, transform] of [
    [start, 'start', 'translate(0 0)'],
    [center, 'middle', 'translate(100 40)'],
    [end, 'end', 'translate(200 80)'],
  ] as const) {
    await expect(container.locator('text')).toHaveAttribute('text-anchor', anchor)
    await expect(container.locator('text')).toHaveAttribute('transform', transform)
  }
  const [a, b, c] = await Promise.all([start, center, end].map(metrics))
  expect(Math.abs(a.length - b.length)).toBeLessThan(1)
  expect(Math.abs(a.length - c.length)).toBeLessThan(1)
  expect(Math.abs((a.x - b.x) - a.length / 2)).toBeLessThan(2)
  expect(Math.abs((a.x - c.x) - a.length)).toBeLessThan(2)
  expect(Math.abs(a.y - b.y)).toBeLessThan(1)
  expect(Math.abs(a.y - c.y)).toBeLessThan(1)
})

test('applies typography and remeasures changed content', async ({ page }) => {
  const small = page.getByTestId('small')
  const large = page.getByTestId('large')
  const [smallMetrics, largeMetrics] = await Promise.all([small, large].map(metrics))
  expect(largeMetrics.length).toBeGreaterThan(smallMetrics.length * 1.7)
  expect(largeMetrics.height).toBeGreaterThan(smallMetrics.height * 1.7)
  const style = await large.locator('text').evaluate((element) => {
    const computed = getComputedStyle(element)
    return { family: computed.fontFamily, size: computed.fontSize, weight: computed.fontWeight, style: computed.fontStyle, decoration: computed.textDecorationLine }
  })
  expect(style.family.toLowerCase()).toContain('arial')
  expect(style.size).toBe('24px')
  expect(Number(style.weight)).toBeGreaterThanOrEqual(700)
  expect(style.style).toBe('italic')
  expect(style.decoration).toContain('underline')

  const changing = page.getByTestId('changing')
  await expect(changing.locator('text')).toHaveText('Short')
  const before = await metrics(changing)
  await page.getByRole('button', { name: 'Change content' }).click()
  await expect(changing.locator('text')).toHaveText('A much longer updated text')
  expect((await metrics(changing)).length).toBeGreaterThan(before.length * 2)
  await expect(page.getByTestId('number').locator('text')).toHaveText('42')
  await expect(page.getByTestId('boolean').locator('text')).toHaveText('false')
})

test('omits hidden text and renders again when its content changes', async ({ page }) => {
  const visibility = page.getByTestId('visibility')
  await expect(page.getByTestId('initially-hidden').locator('text')).toHaveCount(0)
  await expect(visibility.locator('text')).toHaveText('Initially visible')
  await page.getByRole('button', { name: 'Hide text' }).click()
  await expect(visibility.locator('text')).toHaveCount(0)
  await page.getByRole('button', { name: 'Show updated text' }).click()
  await expect(visibility.locator('text')).toHaveText('Shown again')
  expect((await metrics(visibility)).length).toBeGreaterThan(0)
})