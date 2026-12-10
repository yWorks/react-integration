import { GraphEditorInputMode, Point, Rect, type GraphComponent, type INode } from '@yfiles/yfiles'
import { useEffect, useState, type ReactElement } from 'react'
import { GraphComponentProvider, GraphView, ToolTip, type RenderToolTipProps } from '../../index.ts'

type TooltipBridge = {
  graph: GraphComponent | null
  adds: number
  removes: number
  activeListeners: number
  itemQueries: number
  hoverQueries: number
  lastItem: string | null
  lastHoverHandled: boolean
  mounts: number
  cleanups: number
  target: HTMLElement | null
  point: (x: number, y: number) => { x: number; y: number }
  setTone: (tone: string) => void
  setReplacement: (replacement: boolean) => void
  setEnabled: (enabled: boolean) => void
  setMounted: (mounted: boolean) => void
  setView: (visible: boolean) => void
}

declare global {
  interface Window {
    __tooltipScenario: TooltipBridge
  }
}

const state: TooltipBridge = {
  graph: null,
  adds: 0,
  removes: 0,
  activeListeners: 0,
  itemQueries: 0,
  hoverQueries: 0,
  lastItem: null,
  lastHoverHandled: false,
  mounts: 0,
  cleanups: 0,
  target: null,
  point: (x, y) => {
    const graph = state.graph!
    const view = graph.worldToViewCoordinates(new Point(x, y))
    const bounds = graph.htmlElement.getBoundingClientRect()
    return { x: bounds.left + view.x, y: bounds.top + view.y }
  },
  setTone: () => {},
  setReplacement: () => {},
  setEnabled: () => {},
  setMounted: () => {},
  setView: () => {},
}
window.__tooltipScenario = state

type ExtraProps = { tone: string }

function Content({ item, toolTipInputMode, tone }: RenderToolTipProps<ExtraProps>): ReactElement {
  useEffect(() => {
    state.mounts++
    return (): void => { state.cleanups++ }
  }, [])
  const mode = state.graph?.inputMode as GraphEditorInputMode | undefined
  return (
    <div
      data-testid="tooltip-content"
      data-tone={tone}
      data-mode-matches={String(toolTipInputMode === mode?.toolTipInputMode)}
      ref={(element) => { if (element) state.target = element.parentElement }}
      style={{ background: 'white', padding: 8 }}
    >
      {item ? (item as INode).tag.id : 'background'}
    </div>
  )
}

function Replacement(props: RenderToolTipProps<ExtraProps>): ReactElement {
  return <div data-testid="replacement-tooltip"><Content {...props} /></div>
}

function initialize(graph: GraphComponent): void {
  state.graph = graph
  const mode = new GraphEditorInputMode()
  graph.inputMode = mode
  mode.toolTipInputMode.delay = '00:00:00.05'
  mode.toolTipInputMode.toolTipLocationOffset = new Point(15, 15)
  mode.addEventListener('query-item-tool-tip', (event) => {
    state.itemQueries++
    state.lastItem = (event.item as INode | null)?.tag.id ?? null
    if (new URLSearchParams(location.search).has('handled')) {
      event.toolTip = 'Already handled'
      event.handled = true
    }
  })
  mode.toolTipInputMode.addEventListener('query-tool-tip', (event) => {
    state.hoverQueries++
    state.lastHoverHandled = event.handled
  })
  const listeners = new Set<unknown>()
  const add = mode.addEventListener.bind(mode)
  const remove = mode.removeEventListener.bind(mode)
  mode.addEventListener = ((type: string, ...args: unknown[]) => {
    if (type === 'query-item-tool-tip') {
      state.adds++
      listeners.add(args[0])
      state.activeListeners = listeners.size
    }
    return (add as (...args: any[]) => void)(type, ...args)
  }) as typeof mode.addEventListener
  mode.removeEventListener = ((type: string, ...args: unknown[]) => {
    if (type === 'query-item-tool-tip') {
      state.removes++
      listeners.delete(args[0])
      state.activeListeners = listeners.size
    }
    return (remove as (...args: any[]) => void)(type, ...args)
  }) as typeof mode.removeEventListener
  graph.graph.createNode({ layout: new Rect(0, 0, 100, 100), tag: { id: 'node-1' } })
  graph.graph.createNode({ layout: new Rect(200, 0, 100, 100), tag: { id: 'node-2' } })
  graph.zoom = 1
  graph.center = new Point(150, 100)
}

export default function TooltipScenario(): ReactElement {
  const [tone, setTone] = useState('initial')
  const [replacement, setReplacement] = useState(false)
  const [enabled, setEnabled] = useState(true)
  const [mounted, setMounted] = useState(true)
  const [view, setView] = useState(true)
  state.setTone = setTone
  state.setReplacement = setReplacement
  state.setEnabled = setEnabled
  state.setMounted = setMounted
  state.setView = setView
  return (
    <main>
      <GraphComponentProvider>
        {view && <GraphView style={{ width: 640, height: 480 }} onInit={initialize} />}
        {mounted && (
          <ToolTip content={enabled ? (replacement ? Replacement : Content) : undefined} contentProps={{ tone }} />
        )}
      </GraphComponentProvider>
    </main>
  )
}