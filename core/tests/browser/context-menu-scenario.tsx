import { GraphEditorInputMode, Point, Rect, type GraphComponent, type INode } from '@yfiles/yfiles'
import { useState, type ReactElement } from 'react'
import { ContextMenu, GraphComponentProvider, GraphView, type RenderContextMenuProps } from '../../index.ts'

type MenuState = {
  graph: GraphComponent | null
  adds: number
  removes: number
  closes: number
  queries: number
  target: HTMLElement | null
  update: () => void
  replace: () => void
  point: (x: number, y: number) => { x: number; y: number }
}

declare global {
  interface Window {
    __menuTest: MenuState
  }
}

const state: MenuState = {
  graph: null,
  adds: 0,
  removes: 0,
  closes: 0,
  queries: 0,
  target: null,
  update: () => {},
  replace: () => {},
  point: (x, y) => {
    const graph = state.graph!
    const point = graph.worldToViewCoordinates(new Point(x, y))
    const bounds = graph.htmlElement.getBoundingClientRect()
    return { x: bounds.left + point.x, y: bounds.top + point.y }
  },
}
window.__menuTest = state

type ExtraProps = { tone: string; update: () => void; replace: () => void; unmount: () => void }

function Menu({ item, contextMenuInputMode, tone, update, replace, unmount }: RenderContextMenuProps<ExtraProps>): ReactElement {
  return (
    <div data-testid="menu-content" data-tone={tone}
      data-mode-matches={String(contextMenuInputMode === (state.graph?.inputMode as GraphEditorInputMode | undefined)?.contextMenuInputMode)}
      ref={(element) => { if (element && !state.target) state.target = element.parentElement }}
      style={{ background: 'white', padding: 8 }}>
      <span data-testid="menu-item">{item ? (item as INode).tag.id : 'background'}</span>
      <button onClick={update}>Update tone</button>
      <button onClick={replace}>Replace menu</button>
      <button onClick={() => contextMenuInputMode.closeMenu()}>Close menu</button>
      <button onClick={unmount}>Unmount menu</button>
    </div>
  )
}

function Replacement(props: RenderContextMenuProps<ExtraProps>): ReactElement {
  return <div data-testid="replacement-menu"><Menu {...props} /></div>
}

export default function ContextMenuScenario(): ReactElement {
  const [tone, setTone] = useState('initial')
  const [replacement, setReplacement] = useState(false)
  const [mounted, setMounted] = useState(true)
  const [enabled, setEnabled] = useState(true)
  const [view, setView] = useState(true)
  state.update = (): void => setTone('updated')
  state.replace = (): void => setReplacement(true)
  return (
    <main>
      <button onClick={() => setMounted(true)}>Mount menu</button>
      <button onClick={() => setEnabled((value) => !value)}>Toggle renderer</button>
      <button onClick={() => setView((value) => !value)}>Toggle view</button>
      <GraphComponentProvider>
      {view && <GraphView className="menu-graph" style={{ width: 640, height: 480 }} onInit={(graph) => {
        state.graph = graph
        const mode = new GraphEditorInputMode()
        graph.inputMode = mode
        mode.addEventListener('populate-item-context-menu', () => { state.queries++ })
        const add = mode.addEventListener.bind(mode)
        const remove = mode.removeEventListener.bind(mode)
        mode.addEventListener = ((type: string, ...args: unknown[]) => {
          if (type === 'populate-item-context-menu') state.adds++
          return (add as (...args: any[]) => void)(type, ...args)
        }) as typeof mode.addEventListener
        mode.removeEventListener = ((type: string, ...args: unknown[]) => {
          if (type === 'populate-item-context-menu') state.removes++
          return (remove as (...args: any[]) => void)(type, ...args)
        }) as typeof mode.removeEventListener
        mode.contextMenuInputMode.addEventListener('menu-closed', () => { state.closes++ })
        if (new URLSearchParams(location.search).has('handled')) {
          mode.addEventListener('populate-item-context-menu', (event) => { event.handled = true })
        }
        graph.graph.createNode({ layout: new Rect(0, 0, 100, 100), tag: { id: 'node-1' } })
        graph.zoom = 1
        graph.center = new Point(100, 50)
      }} />}
        {mounted && <ContextMenu content={enabled ? (replacement ? Replacement : Menu) : undefined}
          contentProps={{ tone, update: () => setTone('updated'), replace: () => setReplacement(true), unmount: () => setMounted(false) }} />}
      </GraphComponentProvider>
    </main>
  )
}