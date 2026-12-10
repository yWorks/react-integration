import type { GraphComponent } from '@yfiles/yfiles'
import {
  Component,
  StrictMode,
  useCallback,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import {
  GraphComponentProvider,
  GraphOverview,
  GraphView,
  useGraphComponent,
  useGraphComponentReady,
} from '../../index.ts'
import {
  attachGraphComponent,
  createProvidedGraphComponent,
  detachGraphComponent,
  disposeGraphComponent,
  subscribeGraphComponent,
} from '../../src/GraphComponentProvider/GraphComponentLifecycle.ts'

type LifecycleState = {
  graphs: Record<string, GraphComponent>
  events: string[]
  active: Record<string, number>
  versions: Record<string, number>
  disposals: Record<string, number>
  runEdgeCases: () => Record<string, unknown>
}

declare global {
  interface Window {
    __lifecycleTest: LifecycleState
  }
}

const state: LifecycleState = {
  graphs: {},
  events: [],
  active: {},
  versions: {},
  disposals: {},
  runEdgeCases,
}
window.__lifecycleTest = state
const observedGraphs = new WeakSet<GraphComponent>()

function Probe({ name, version = 0 }: { name: string; version?: number }): ReactElement {
  const graph = useGraphComponent()
  state.graphs[name] = graph
  if (!observedGraphs.has(graph)) {
    observedGraphs.add(graph)
    const cleanUp = graph.cleanUp.bind(graph)
    graph.cleanUp = (): void => {
      state.disposals[name] = (state.disposals[name] ?? 0) + 1
      cleanUp()
    }
  }
  useGraphComponentReady(useCallback((component: GraphComponent) => {
    state.versions[name] = version
    state.events.push(`${name}:ready:${component === state.graphs[name]}`)
    state.active[name] = (state.active[name] ?? 0) + 1
    return (): void => {
      state.events.push(`${name}:cleanup`)
      state.active[name]--
    }
  }, [name, version]))
  return <span data-testid={`probe-${name}`} />
}

function MissingProvider(): ReactElement {
  useGraphComponent()
  return <span>Unexpected provider</span>
}

function MissingOverview(): ReactElement {
  return <GraphOverview />
}

class ExpectedErrorBoundary extends Component<
  { children: ReactNode; label: string },
  { message: string }
> {
  state = { message: '' }

  static getDerivedStateFromError(error: Error): { message: string } {
    return { message: error.message }
  }

  render(): ReactNode {
    return this.state.message
      ? <output data-testid={`${this.props.label}-error`}>{this.state.message}</output>
      : this.props.children
  }
}

const viewStyle = { width: 420, height: 400 }

export default function LifecycleScenario(): ReactElement {
  const [view, setView] = useState(false)
  const [subscriber, setSubscriber] = useState(true)
  const [version, setVersion] = useState(0)
  const [strict, setStrict] = useState(true)
  const [missing, setMissing] = useState(false)
  const [duplicate, setDuplicate] = useState(false)
  const [missingOverview, setMissingOverview] = useState(false)
  const [provider, setProvider] = useState(true)

  return (
    <main>
      <button onClick={() => setView((value) => !value)}>Toggle shared view</button>
      <button onClick={() => setSubscriber((value) => !value)}>Toggle subscriber</button>
      <button onClick={() => setVersion((value) => value + 1)}>Replace subscriber</button>
      <button onClick={() => setStrict(false)}>Unmount strict provider</button>
      <button onClick={() => setMissing(true)}>Trigger missing provider</button>
      <button onClick={() => setDuplicate(true)}>Trigger duplicate attachment</button>
      <button onClick={() => setMissingOverview(true)}>Trigger missing overview provider</button>
      <button onClick={() => setProvider(false)}>Unmount shared provider</button>
      {provider && <GraphComponentProvider>
        <Probe name="sibling" />
        {subscriber && <Probe name="subscriber" version={version} />}
        {view && (
          <GraphView className="shared-view" style={viewStyle} onInit={(graph) => {
            state.graphs.initialized = graph
            state.events.push('shared:init')
          }}>
            <Probe name="child" />
          </GraphView>
        )}
      </GraphComponentProvider>}
      <GraphComponentProvider>
        <Probe name="independent" />
        <GraphView className="independent-view" style={viewStyle} onInit={() => {
          state.events.push('independent:init')
        }} />
      </GraphComponentProvider>
      {strict && (
        <StrictMode>
          <GraphComponentProvider>
            <Probe name="strict" />
            <GraphView className="strict-view" style={viewStyle} onInit={() => {
              state.events.push('strict:init')
            }} />
          </GraphComponentProvider>
        </StrictMode>
      )}
      {missing && <ExpectedErrorBoundary label="missing"><MissingProvider /></ExpectedErrorBoundary>}
      {missingOverview && <ExpectedErrorBoundary label="missing-overview"><MissingOverview /></ExpectedErrorBoundary>}
      {duplicate && (
        <ExpectedErrorBoundary label="duplicate">
          <GraphComponentProvider>
            <GraphView style={viewStyle} />
            <GraphView style={viewStyle} />
          </GraphComponentProvider>
        </ExpectedErrorBoundary>
      )}
    </main>
  )
}

function errorMessage(action: () => void): string {
  try {
    action()
    return 'NO ERROR'
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

function runEdgeCases(): Record<string, unknown> {
  const host = document.createElement('div')
  const otherHost = document.createElement('div')
  host.style.cssText = otherHost.style.cssText = 'width: 400px; height: 400px'
  document.body.append(host, otherHost)
  const graph = createProvidedGraphComponent()
  const result: Record<string, unknown> = {}
  const events: string[] = []
  try {
    const unsubscribe = subscribeGraphComponent(graph, () => {
      events.push('ready')
      return (): void => { events.push('cleanup') }
    })
    const removeFailing = subscribeGraphComponent(graph, () => { throw new Error('ready failure') })
    result.attachError = errorMessage(() => attachGraphComponent(graph, host, () => events.push('init')))
    result.rolledBack = !host.contains(graph.htmlElement)
    removeFailing()
    attachGraphComponent(graph, host, () => events.push('unexpected reinit'))
    attachGraphComponent(graph, host, () => events.push('unexpected duplicate init'))
    result.duplicateError = errorMessage(() => attachGraphComponent(graph, otherHost))
    detachGraphComponent(graph, otherHost)
    result.wrongHostPreserved = host.contains(graph.htmlElement)
    result.immediateError = errorMessage(() => subscribeGraphComponent(graph, () => {
      throw new Error('immediate failure')
    }))
    unsubscribe()
    unsubscribe()
    detachGraphComponent(graph, host)
    detachGraphComponent(graph, host)
    result.events = [...events]

    const removeBadCleanup = subscribeGraphComponent(graph, () => (): void => { throw new Error('cleanup failure') })
    subscribeGraphComponent(graph, () => (): void => { events.push('other cleanup') })
    attachGraphComponent(graph, host)
    result.cleanupError = errorMessage(() => detachGraphComponent(graph, host))
    result.cleanupContinued = events.includes('other cleanup')
    result.detachedAfterCleanupError = !host.contains(graph.htmlElement)
    removeBadCleanup()
    attachGraphComponent(graph, otherHost)
    disposeGraphComponent(graph)
    disposeGraphComponent(graph)
    result.disposedDetached = !otherHost.contains(graph.htmlElement)
    result.attachDisposed = errorMessage(() => attachGraphComponent(graph, host))
    result.subscribeDisposed = errorMessage(() => subscribeGraphComponent(graph, () => {}))
  } finally {
    disposeGraphComponent(graph)
    host.remove()
    otherHost.remove()
  }

  const initGraph = createProvidedGraphComponent()
  const initHost = document.createElement('div')
  document.body.append(initHost)
  try {
    result.initError = errorMessage(() => attachGraphComponent(initGraph, initHost, () => {
      throw new Error('init failure')
    }))
    result.initRolledBack = !initHost.contains(initGraph.htmlElement)
    let retriedInit = false
    attachGraphComponent(initGraph, initHost, () => { retriedInit = true })
    result.initNotRetried = !retriedInit && initHost.contains(initGraph.htmlElement)
  } finally {
    disposeGraphComponent(initGraph)
    initHost.remove()
  }

  const failingDisposeGraph = createProvidedGraphComponent()
  const disposeHost = document.createElement('div')
  document.body.append(disposeHost)
  try {
    let otherCleaned = 0
    subscribeGraphComponent(failingDisposeGraph, () => (): void => { throw new Error('dispose cleanup failure') })
    subscribeGraphComponent(failingDisposeGraph, () => (): void => { otherCleaned++ })
    attachGraphComponent(failingDisposeGraph, disposeHost)
    result.disposeError = errorMessage(() => disposeGraphComponent(failingDisposeGraph))
    result.disposeCleanedOthers = otherCleaned === 1
    result.disposeErrorDetached = !disposeHost.contains(failingDisposeGraph.htmlElement)
    result.disposeAgain = errorMessage(() => disposeGraphComponent(failingDisposeGraph))
    result.subscribeAfterFailedDispose = errorMessage(() => subscribeGraphComponent(failingDisposeGraph, () => {}))
  } finally {
    disposeGraphComponent(failingDisposeGraph)
    disposeHost.remove()
  }
  return result
}