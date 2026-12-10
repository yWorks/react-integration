import { type ReactElement, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  GraphViewerInputMode,
  type GraphComponent,
  type IEdge,
  PolylineEdgeStyle,
  Size,
} from '@yfiles/yfiles'
import {
  GraphComponentProvider,
  GraphView,
  HtmlComponentLabelStyle,
  HtmlComponentNodeStyle,
  useGraphComponent,
  useGraphComponentReady,
  usePropsProvider,
} from '@yfiles/react-integration'
import { NetworkTrafficLabel, NetworkTrafficOverlay } from './NetworkTrafficLabel.tsx'
import type { TrafficLevel, TrafficReading, TrafficState } from './traffic-state.ts'
import './NetworkTelemetryExample.css'
import { createPortal } from 'react-dom'
import { createNetwork, type Service } from './data.ts'
import { NetworkServiceNode } from './NetworkServiceNode.tsx'

type FlowEvent = { id: number; route: string; rate: number; state: TrafficLevel }
export type ServiceNodeState = { selectedServiceId: string | null }

const normalEdgeStyle = new PolylineEdgeStyle({ stroke: '#4d9b88', smoothingLength: 8 })
const busyEdgeStyle = new PolylineEdgeStyle({ stroke: '#e4a63d', smoothingLength: 8 })
const overloadedEdgeStyle = new PolylineEdgeStyle({ stroke: '#d65f73', smoothingLength: 8 })
const initialTraffic: TrafficReading = { rate: 0, state: 'normal' }

function NetworkTelemetryContent(): ReactElement {
  const graphComponent = useGraphComponent()
  const [showGraph, setShowGraph] = useState(true)
  const [traffic, setTraffic] = useState<TrafficState>({})
  const [attached, setAttached] = useState(false)
  const [totalRequests, setTotalRequests] = useState(0)
  const [lastRate, setLastRate] = useState(0)
  const [latestReading, setLatestReading] = useState(initialTraffic)
  const [selectedService, setSelectedService] = useState<Service | undefined>()
  const [recentFlows, setRecentFlows] = useState<FlowEvent[]>([])
  const nextEventId = useRef(0)
  const [element] = useState(() => {
    const host = document.createElement('div')
    host.className = 'network-telemetry-overlay'
    host.setAttribute('aria-label', 'Graph overlay showing the latest edge rate')
    return host
  })

  useEffect(() => {
    graphComponent.overlayPanel.append(element)
    return (): void => element.remove()
  }, [element, graphComponent])

  const trafficPropsProvider = usePropsProvider({ traffic })
  const nodeState = useMemo<ServiceNodeState>(
    () => ({ selectedServiceId: selectedService?.id ?? null }),
    [selectedService?.id],
  )
  const nodePropsProvider = usePropsProvider(nodeState)
  const nodeStyle = useMemo(
    () =>
      new HtmlComponentNodeStyle<Service, ServiceNodeState>({
        component: NetworkServiceNode,
        propsProvider: nodePropsProvider,
      }),
    [nodePropsProvider],
  )
  const trafficLabelStyle = useMemo(
    () =>
      new HtmlComponentLabelStyle({
        component: NetworkTrafficLabel,
        size: new Size(88, 26),
        propsProvider: trafficPropsProvider,
      }),
    [trafficPropsProvider],
  )

  const onInit = useCallback(
    (graphComponent: GraphComponent): void => {
      createNetwork(graphComponent, trafficLabelStyle, nodeStyle, normalEdgeStyle)
    },
    [nodeStyle, trafficLabelStyle],
  )

  useGraphComponentReady(
    useCallback((graphComponent: GraphComponent): (() => void) => {
      const edges: IEdge[] = [...graphComponent.graph.edges]

      const updateSelectedService = (): void => {
        setSelectedService(graphComponent.selection.nodes.at(0)?.tag as Service | undefined)
      }
      const abortController = new AbortController()
      ;(graphComponent.inputMode as GraphViewerInputMode).addEventListener(
        'multi-selection-finished',
        updateSelectedService,
        { signal: abortController.signal },
      )
      updateSelectedService()

      let tick = 0
      const updateTraffic = (): void => {
        if (edges.length === 0) return
        const edge = edges[tick % edges.length]!
        const rate =
          18 + Math.round((Math.sin(tick * 1.73) + 1) * 42) + Math.round(Math.random() * 24)
        const state: TrafficLevel = rate >= 82 ? 'overloaded' : rate >= 58 ? 'busy' : 'normal'
        const edgeId = (edge.tag as { edgeId: string }).edgeId
        const reading = { rate, state }
        const sourceName = (edge.sourceNode?.tag as Service | undefined)?.name ?? 'Service'
        const targetName = (edge.targetNode?.tag as Service | undefined)?.name ?? 'Service'

        setTraffic((current) => ({ ...current, [edgeId]: reading }))
        setLatestReading(reading)
        graphComponent.graph.setStyle(
          edge,
          state === 'overloaded'
            ? overloadedEdgeStyle
            : state === 'busy'
              ? busyEdgeStyle
              : normalEdgeStyle,
        )
        setLastRate(rate)
        setTotalRequests((total) => total + Math.round(rate * 0.9))
        setRecentFlows((current) =>
          [
            {
              id: nextEventId.current++,
              route: `${sourceName} → ${targetName}`,
              rate,
              state,
            },
            ...current,
          ].slice(0, 5),
        )
        tick += 1
      }

      updateTraffic()
      const interval = window.setInterval(updateTraffic, 900)
      setAttached(true)

      return (): void => {
        window.clearInterval(interval)
        abortController.abort()
        setAttached(false)
      }
    }, []),
  )

  const fitGraph = (): void => {
    if (showGraph) void graphComponent.fitGraphBounds()
  }

  return (
    <>
      {createPortal(<NetworkTrafficOverlay reading={latestReading} />, element)}
      <div className="example-actions">
        <button onClick={() => setShowGraph((visible) => !visible)}>
          {showGraph ? 'Detach graph view' : 'Reattach graph view'}
        </button>
        <button className="secondary" onClick={fitGraph} disabled={!showGraph}>
          Fit network
        </button>
        <span className="hint">
          Detaching pauses telemetry updates and removes the GraphView. The provider keeps the graph
          and its state; reattaching mounts a fresh GraphView.
        </span>
      </div>
      <div className="network-telemetry-layout">
        <section
          className="network-telemetry-graph-section"
          aria-label="Microservice network graph"
        >
          {showGraph ? (
            <GraphView onInit={onInit} className="graph-frame telemetry-graph"></GraphView>
          ) : (
            <div className="graph-frame graph-detached" role="status">
              <div className="detached-card">
                <span className="detached-icon">Ⅱ</span>
                <strong>Graph view detached</strong>
                <span>The graph is still owned by the provider.</span>
                <span>Reattach to resume traffic updates.</span>
              </div>
            </div>
          )}
        </section>
        <aside className="telemetry-panel" aria-label="Live network telemetry">
          <div className="telemetry-title-row">
            <div>
              <span className="telemetry-eyebrow">NETWORK OPERATIONS</span>
              <h3>Live telemetry</h3>
            </div>
            <span className={`live-badge ${attached ? '' : 'paused'}`}>
              <span className="live-dot" /> {attached ? 'STREAMING' : 'PAUSED'}
            </span>
          </div>
          <p className="activity-description">
            {attached
              ? 'Traffic updates and selection tracking are active.'
              : 'The graph view is detached. Traffic polling and selection tracking are stopped.'}
          </p>
          <div className="metrics-grid">
            <div className="metric-card">
              <span>Processed</span>
              <strong>{totalRequests.toLocaleString()}</strong>
              <small>requests this session</small>
            </div>
            <div className="metric-card">
              <span>Latest flow</span>
              <strong>{lastRate}</strong>
              <small>requests / second</small>
            </div>
          </div>
          <section className="service-card" aria-live="polite">
            <span className="telemetry-section-label">SELECTED SERVICE</span>
            {selectedService ? (
              <>
                <strong>{selectedService.name}</strong>
                <p>{selectedService.description}</p>
              </>
            ) : (
              <>
                <strong>No service selected</strong>
                <p>Select a node in the graph to inspect its role.</p>
              </>
            )}
          </section>
          <section className="flow-section">
            <div className="flow-heading">
              <span className="telemetry-section-label">RECENT FLOWS</span>
              <span className="flow-window">900 ms interval</span>
            </div>
            {recentFlows.length > 0 ? (
              <ul>
                {recentFlows.map((flow) => (
                  <li key={flow.id}>
                    <span className={`flow-state ${flow.state}`} />
                    <span className="flow-route">{flow.route}</span>
                    <strong>{flow.rate}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-flows">Flows appear when the graph view attaches.</p>
            )}
          </section>
          <div className="telemetry-legend">
            <span>
              <i className="normal" />
              Normal
            </span>
            <span>
              <i className="busy" />
              Busy
            </span>
            <span>
              <i className="overloaded" />
              Overloaded
            </span>
          </div>
        </aside>
      </div>
    </>
  )
}

export function NetworkTelemetryExample(): ReactElement {
  return (
    <GraphComponentProvider>
      <NetworkTelemetryContent />
    </GraphComponentProvider>
  )
}
