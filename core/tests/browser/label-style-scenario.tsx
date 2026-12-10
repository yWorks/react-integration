import {
  FreeNodeLabelModel,
  HtmlVisual,
  LabelStyleBase,
  Rect,
  Size,
  type GraphComponent,
  type ILabel,
  type IRenderContext,
  type IVisualCreator,
  type TaggedHtmlVisual,
  type TaggedSvgVisual,
  type Visual,
} from '@yfiles/yfiles'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { flushSync } from 'react-dom'
import {
  GraphView,
  HtmlComponentLabelStyle,
  SvgComponentLabelStyle,
  type LabelComponentProps,
} from '../../index.ts'

type Kind = 'svg' | 'html'
type Tag = { category: string; kind: Kind; live: boolean }
type Extra = { status: string }
type Style = SvgComponentLabelStyle<Tag, Extra> | HtmlComponentLabelStyle<Tag, Extra>
type Probe = {
  label: ILabel
  style: Style
  context: IRenderContext
  creator: IVisualCreator
  visual: Visual
  element: Element
  providerArguments: number[]
  renders: number
  mounts: number
  cleanups: number
}
type Bridge = {
  probes: Partial<Record<Kind, Probe>>
  liveLabels: Partial<Record<Kind, ILabel>>
  liveMounts: Record<Kind, number>
  liveCleanups: Record<Kind, number>
  graph: GraphComponent | null
  update: (kind: Kind, action: 'none' | 'text' | 'tag' | 'layout') => boolean
  geometry: (kind: Kind) => { actual: string | number[] | null; expected: string | number[] | null; bounds: number[] }
  remove: (kind: Kind) => void
  updateLive: (kind: Kind) => void
  disposeProbe: (kind: Kind) => void
  metadata: (kind: Kind) => {
    clone: boolean
    sameRenderer: boolean
    sameComponent: boolean
    sameProvider: boolean
    size: number[]
    defaultSize: number[]
    providerArguments: boolean
    labelProp: boolean
    zoomProp: boolean
  }
}

declare global {
  interface Window {
    __labelStyleTest: Bridge
  }
}

const bridge: Bridge = {
  probes: {},
  liveLabels: {},
  liveMounts: { svg: 0, html: 0 },
  liveCleanups: { svg: 0, html: 0 },
  graph: null,
  update,
  geometry,
  remove,
  updateLive,
  disposeProbe,
  metadata,
}
window.__labelStyleTest = bridge
const model = new FreeNodeLabelModel()

function Content({ label, zoom, tag, status }: LabelComponentProps<Tag, Extra>): ReactElement {
  const probe = bridge.probes[tag.kind]
  if (!tag.live && probe) {
    probe.renders++
    seenLabel[tag.kind] = label
    seenZoom[tag.kind] = zoom
  }
  useEffect(() => {
    if (tag.live) bridge.liveMounts[tag.kind]++
    else if (probe) probe.mounts++
    return (): void => {
      if (tag.live) bridge.liveCleanups[tag.kind]++
      else if (probe) probe.cleanups++
    }
  }, [])
  const props = {
    'data-testid': `${tag.live ? 'live' : 'probe'}-${tag.kind}`,
    'data-status': status,
    'data-category': tag.category,
  }
  return tag.kind === 'svg' ? (
    <text {...props} x={2} y={16}>
      {label.text}
    </text>
  ) : (
    <span {...props}>{label.text}</span>
  )
}
const seenLabel: Partial<Record<Kind, ILabel>> = {}
const seenZoom: Partial<Record<Kind, number>> = {}

function init(component: GraphComponent, getStatus: (kind: Kind) => string): void {
  bridge.graph = component
  const graph = component.graph
  const context = component.createRenderContext()
  for (const [index, kind] of (['svg', 'html'] as const).entries()) {
    const node = graph.createNode({ layout: new Rect(30, 30 + index * 120, 180, 90) })
    const live = graph.addLabel(node, `Live ${kind}`)
    live.tag = { category: 'live', kind, live: true } satisfies Tag
    const label = graph.addLabel(node, 'Initial')
    label.tag = { category: 'first', kind, live: false } satisfies Tag
    const providerArguments: number[] = []
    const provider = (...args: unknown[]): Extra => {
      providerArguments.push(args.length)
      return { status: getStatus(kind) }
    }
    const options = { component: Content, size: [130, 35] as const, propsProvider: provider }
    const style: Style =
      kind === 'svg' ? new SvgComponentLabelStyle(options) : new HtmlComponentLabelStyle(options)
    graph.setStyle(live, style)
    bridge.liveLabels[kind] = live
    const creator = style.renderer.getVisualCreator(label, style)
    const visual = creator.createVisual(context)!
    const element =
      kind === 'svg'
        ? (visual as TaggedSvgVisual<SVGGElement, unknown>).svgElement
        : (visual as TaggedHtmlVisual<HTMLDivElement, unknown>).element
    const probe: Probe = {
      label,
      style,
      context,
      creator,
      visual,
      element,
      providerArguments,
      renders: 0,
      mounts: 0,
      cleanups: 0,
    }
    bridge.probes[kind] = probe
    const host = document.getElementById(`label-probe-${kind}`)!
    host.appendChild(element)
  }
  component.fitGraphBounds()
}

function getProbe(kind: Kind): Probe {
  const probe = bridge.probes[kind]
  if (!probe || !bridge.graph) throw new Error('Label scenario is not initialized')
  return probe
}

function update(kind: Kind, action: 'none' | 'text' | 'tag' | 'layout'): boolean {
  const probe = getProbe(kind)
  const graph = bridge.graph!.graph
  if (action === 'text') graph.setLabelText(probe.label, 'Updated')
  if (action === 'tag') probe.label.tag = { category: 'second', kind, live: false } satisfies Tag
  if (action === 'layout') {
    graph.setLabelPreferredSize(probe.label, new Size(160, 45))
    graph.setLabelLayoutParameter(
      probe.label,
      model.createParameter([0, 0], [25, 30], [0, 0], [0, 0], Math.PI / 6),
    )
  }
  const creator = probe.style.renderer.getVisualCreator(probe.label, probe.style)
  let result: Visual | null = null
  flushSync(() => {
    result = creator.updateVisual(probe.context, probe.visual)
  })
  return result === probe.visual
}

function geometry(kind: Kind): {
  actual: string | number[] | null
  expected: string | number[] | null
  bounds: number[]
} {
  const { element, context, label } = getProbe(kind)
  const bounds = label.layout.bounds
  if (kind === 'svg') {
    const expected = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    LabelStyleBase.createLayoutTransform(context, label.layout, true).applyTo(expected)
    const values = (group: SVGGElement): number[] => {
      const { a, b, c, d, e, f } = group.transform.baseVal.getItem(0).matrix
      return [a, b, c, d, e, f]
    }
    return {
      actual: values(element as SVGGElement),
      expected: values(expected),
      bounds: [bounds.x, bounds.y, bounds.width, bounds.height],
    }
  }
  const expected = document.createElement('div')
  HtmlVisual.setLayout(expected, bounds)
  return {
    actual: element.getAttribute('style'),
    expected: expected.getAttribute('style'),
    bounds: [bounds.x, bounds.y, bounds.width, bounds.height],
  }
}

function remove(kind: Kind): void {
  const label = bridge.liveLabels[kind]
  if (!label || !bridge.graph) throw new Error('Label scenario is not initialized')
  bridge.graph.graph.remove(label)
}

function updateLive(kind: Kind): void {
  const label = bridge.liveLabels[kind]
  const component = bridge.graph
  if (!label || !component) throw new Error('Label scenario is not initialized')
  component.graph.setLabelText(label, `Updated live ${kind}`)
  label.tag = { category: 'updated-live', kind, live: true } satisfies Tag
  component.graph.invalidateDisplays()
  component.updateVisual()
}

function disposeProbe(kind: Kind): void {
  const probe = getProbe(kind)
  probe.context.childVisualRemoved(probe.visual)
  probe.element.remove()
}

function metadata(kind: Kind): ReturnType<Bridge['metadata']> {
  const { style, label, context, providerArguments } = getProbe(kind)
  const clone = style.clone()
  const size = style.renderer.getPreferredSize(label, style)
  const defaultStyle =
    kind === 'svg'
      ? new SvgComponentLabelStyle({ component: (): null => null })
      : new HtmlComponentLabelStyle({ component: (): null => null })
  const defaultSize = defaultStyle.renderer.getPreferredSize(label, defaultStyle)
  return {
    clone: clone !== style && clone instanceof style.constructor,
    sameRenderer: clone.renderer === style.renderer,
    sameComponent: clone.component === style.component,
    sameProvider: clone.propsProvider === style.propsProvider,
    size: [size.width, size.height],
    defaultSize: [defaultSize.width, defaultSize.height],
    providerArguments: providerArguments.length > 0 && providerArguments.every((count) => count === 0),
    labelProp: seenLabel[kind] === label,
    zoomProp: seenZoom[kind] === context.zoom,
  }
}

export default function LabelStyleScenario(): ReactElement {
  const [status, setStatus] = useState<Record<Kind, string>>({ svg: 'alpha', html: 'alpha' })
  const statusRef = useRef(status)
  statusRef.current = status
  return (
    <main>
      <GraphView
        style={{ width: 500, height: 350 }}
        onInit={(component) =>
          queueMicrotask(() => init(component, (kind) => statusRef.current[kind]))
        }
      />
      {(['svg', 'html'] as const).map((kind) => (
        <button
          key={kind}
          data-testid={`state-${kind}`}
          onClick={() => setStatus((current) => ({ ...current, [kind]: 'beta' }))}
        >
          {status[kind]}
        </button>
      ))}
      <svg width="200" height="100">
        <g id="label-probe-svg" />
      </svg>
      <div id="label-probe-html" />
    </main>
  )
}
