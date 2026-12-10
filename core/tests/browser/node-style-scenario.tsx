import {
  Point,
  Rect,
  INode,
  type GraphComponent,
  type IRenderContext,
  type TaggedHtmlVisual,
  type TaggedSvgVisual,
} from '@yfiles/yfiles'
import { useEffect, type ReactElement } from 'react'
import type { Root } from 'react-dom/client'
import { GraphView, HtmlComponentNodeStyle, SvgComponentNodeStyle, type NodeComponentProps } from '../../index.ts'

type Kind = 'svg' | 'html'
type Tag = { label: string }
type Extra = { status: string }
type Style = SvgComponentNodeStyle<Tag, Extra> | HtmlComponentNodeStyle<Tag, Extra>
type ProbeVisual = TaggedSvgVisual<SVGGElement, { root: Root }> | TaggedHtmlVisual<HTMLDivElement, { root: Root }>
type Probe = { context: IRenderContext; visual: ProbeVisual; node: INode }

type NodeStyleState = {
  graph: GraphComponent | null
  nodes: Partial<Record<Kind, INode>>
  styles: Partial<Record<Kind, Style>>
  renders: Record<string, number>
  mounts: Record<string, number>
  cleanups: Record<string, number>
  providerArguments: Partial<Record<Kind, number>>
  status: string
  probes: Partial<Record<Kind, Probe>>
  geometry: (kind: Kind) => Record<string, unknown>
  updateGraph: (kind: Kind, action: 'tag' | 'state' | 'layout' | 'remove') => void
  createProbe: (kind: Kind) => void
  updateProbe: (kind: Kind, action: 'same' | 'layout' | 'tag' | 'state') => boolean
  disposeProbe: (kind: Kind) => void
}

declare global {
  interface Window { __nodeStyleTest: NodeStyleState }
}

const state: NodeStyleState = {
  graph: null, nodes: {}, styles: {}, renders: {}, mounts: {}, cleanups: {},
  providerArguments: {}, status: 'initial', probes: {}, geometry, updateGraph,
  createProbe, updateProbe, disposeProbe,
}
window.__nodeStyleTest = state
function NodeContent({ node, tag, zoom, status }: NodeComponentProps<Tag, Extra>): ReactElement {
  const key = tag.label.startsWith('Probe') ? `probe-${tag.label.split(':')[1]}` : tag.label.split(':')[0]
  state.renders[key] = (state.renders[key] ?? 0) + 1
  useEffect(() => {
    state.mounts[key] = (state.mounts[key] ?? 0) + 1
    return (): void => { state.cleanups[key] = (state.cleanups[key] ?? 0) + 1 }
  }, [key])
  const kind: Kind = key.endsWith('svg') ? 'svg' : 'html'
  const attributes = {
    'data-testid': `node-${key}`,
    'data-status': status,
    'data-node': String(node === state.nodes[kind] || node === state.probes[kind]?.node),
    'data-zoom': zoom,
    'data-width': node.layout.width,
    'data-height': node.layout.height,
  }
  return kind === 'svg'
    ? <g {...attributes}><rect width={node.layout.width} height={node.layout.height} /><text y="20">{tag.label}</text></g>
    : <div {...attributes}>{tag.label}</div>
}

function initialize(graph: GraphComponent): void {
  state.graph = graph
  for (const kind of ['svg', 'html'] as const) {
    const options = {
      component: NodeContent,
      propsProvider: (...args: unknown[]): Extra => {
        state.providerArguments[kind] = args.length
        return { status: state.status }
      },
    }
    const style: Style = kind === 'svg' ? new SvgComponentNodeStyle(options) : new HtmlComponentNodeStyle(options)
    state.styles[kind] = style
    state.nodes[kind] = graph.graph.createNode({
      layout: new Rect(kind === 'svg' ? 20 : 200, 30, 100, 60),
      style,
      tag: { label: `${kind}:initial` },
    })
  }
  graph.fitGraphBounds()
}

function requireNode(kind: Kind): { graph: GraphComponent; node: INode; style: Style } {
  const graph = state.graph
  const node = state.nodes[kind]
  const style = state.styles[kind]
  if (!graph || !node || !style) throw new Error(`Missing ${kind} node`)
  return { graph, node, style }
}

function geometry(kind: Kind): Record<string, unknown> {
  const { graph, node, style } = requireNode(kind)
  const renderer = style.renderer
  const context = graph.createRenderContext()
  const bounds = renderer.getBoundsProvider(node, style).getBounds(context)
  const shape = renderer.getShapeGeometry(node, style)
  const intersection = shape.getIntersection(new Point(bounds.center.x, bounds.center.y), new Point(bounds.x - 20, bounds.center.y))
  const clone = style.clone()
  return {
    bounds: [bounds.x, bounds.y, bounds.width, bounds.height],
    inside: shape.isInside(new Point(bounds.center.x, bounds.center.y)),
    outside: shape.isInside(new Point(bounds.x - 10, bounds.y - 10)),
    intersection: intersection && [intersection.x, intersection.y],
    visible: renderer.getVisibilityTestable(node, style).isVisible(context, bounds),
    invisible: renderer.getVisibilityTestable(node, style).isVisible(context, new Rect(-1000, -1000, 10, 10)),
    noLookup: renderer.getContext(node, style).lookup(INode) === null,
    cloneDistinct: clone !== style,
    cloneType: clone.constructor === style.constructor,
    cloneRenderer: clone.renderer === renderer,
    cloneComponent: clone.component === style.component,
    cloneProvider: clone.propsProvider === style.propsProvider,
  }
}

function updateGraph(kind: Kind, action: 'tag' | 'state' | 'layout' | 'remove'): void {
  const { graph, node } = requireNode(kind)
  if (action === 'tag') node.tag = { label: `${kind}:updated` }
  if (action === 'state') state.status = 'updated'
  if (action === 'layout') graph.graph.setNodeLayout(node, new Rect(kind === 'svg' ? 50 : 230, 70, 120, 80))
  if (action === 'remove') graph.graph.remove(node)
  graph.graph.invalidateDisplays()
  graph.updateVisual()
}

function createProbe(kind: Kind): void {
  const { graph, style } = requireNode(kind)
  const node = graph.graph.createNode({ layout: new Rect(0, 0, 40, 30), tag: { label: `Probe:${kind}` } })
  const context = graph.createRenderContext()
  const creator = style.renderer.getVisualCreator(node, style)
  const visual = creator.createVisual(context) as ProbeVisual
  state.probes[kind] = { node, context, visual }
}

function updateProbe(kind: Kind, action: 'same' | 'layout' | 'tag' | 'state'): boolean {
  const probe = state.probes[kind]
  const { graph, style } = requireNode(kind)
  if (!probe) throw new Error(`Missing ${kind} probe`)
  if (action === 'layout') graph.graph.setNodeLayout(probe.node, new Rect(12, 14, 70, 50))
  if (action === 'tag') probe.node.tag = { label: `Probe:${kind}:updated` }
  if (action === 'state') state.status = 'probe-updated'
  const creator = style.renderer.getVisualCreator(probe.node, style)
  return creator.updateVisual(probe.context, probe.visual) === probe.visual
}

function disposeProbe(kind: Kind): void {
  const probe = state.probes[kind]
  if (!probe || !state.graph) throw new Error(`Missing ${kind} probe`)
  probe.visual.tag.root.unmount()
  state.graph.graph.remove(probe.node)
  delete state.probes[kind]
}

export default function NodeStyleScenario(): ReactElement {
  return <GraphView style={{ width: 640, height: 400 }} onInit={initialize} />
}