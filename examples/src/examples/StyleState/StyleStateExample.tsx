import {
  type ReactElement,
  useCallback,
  useEffect,
  useState
} from 'react'
import {
  GraphComponent,
  GraphViewerInputMode,
  INode,
  LabelStyle,
  Point,
  Size,
} from '@yfiles/yfiles'
import {
  GraphComponentProvider,
  GraphView,
  type NodeComponentProps,
  type PropsProvider,
  type RenderToolTipProps,
  ToolTip,
  useGraphComponent,
  usePropsProvider,
} from '@yfiles/react-integration'
import { metricCardLabelStyle, styleStateNodeStyle } from './styles.tsx'
import { ColorPicker } from './ColorPicker.tsx'
import '../shared.css'
import './StyleStateExample.css'

export type StyleState = { color: string; metric: number; selectedNodes: INode[] | null }
export type DemoTag = { name: string; color: string; description?: string; progress?: number }
export type NodeProps = NodeComponentProps<DemoTag, StyleState>

type StyleStateToolTipProps = RenderToolTipProps<{ state: StyleState }>

function StyleStateToolTip({ item, state }: StyleStateToolTipProps): ReactElement {
  const tag = (item as { tag?: unknown }).tag
  const title =
    typeof tag === 'string'
      ? tag
      : tag && typeof tag === 'object' && 'name' in tag && typeof tag.name === 'string'
        ? tag.name
        : 'Graph item'
  const trafficPercent = Math.round(Math.min(Math.max(state.metric, 0), 1) * 100)

  return (
    <div className="state-tooltip">
      <strong>{title}</strong>
      <span>
        {item && item instanceof INode && state.selectedNodes?.includes(item)
          ? 'Selected node'
          : 'Click to select'}
      </span>
      <div
        className="traffic-meter"
        role="meter"
        aria-label="Current traffic"
        aria-valuenow={trafficPercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="traffic-meter-fill"
          style={{ width: `${trafficPercent}%`, backgroundColor: state.color }}
        />
      </div>
      <small>Live traffic: {trafficPercent}%</small>
    </div>
  )
}

function populateDemoGraph(graphComponent: GraphComponent): void {
  const graph = graphComponent.graph
  graph.nodeDefaults.size = new Size(120, 60)
  const node1Tag = { name: 'Server' }
  const node2Tag = { name: 'User' }
  const node1 = graph.createNodeAt(new Point(0, 0), undefined, node1Tag)
  const node2 = graph.createNodeAt(new Point(500, 90), undefined, node2Tag)
  const edge = graph.createEdge(node1, node2)
  graph.addLabel({
    owner: edge,
    text: 'Live Traffic',
    tag: {
      icon: '⚡',
    },
  })
  void graphComponent.fitGraphBounds()
}

function initializeStyleStateGraph(
  graphComponent: GraphComponent,
  propsProvider: PropsProvider<StyleState>,
): void {
  graphComponent.inputMode = new GraphViewerInputMode()
  graphComponent.graph.nodeDefaults.labels.style = new LabelStyle()
  graphComponent.graph.edgeDefaults.labels.style = metricCardLabelStyle(propsProvider)
  graphComponent.graph.nodeDefaults.style = styleStateNodeStyle(propsProvider)
  populateDemoGraph(graphComponent)
}

const initialNodeColor = '#b9def0'

export function StyleStateExample(): ReactElement {
  return (
    <GraphComponentProvider>
      <StyleStateExampleContent />
    </GraphComponentProvider>
  )
}

function StyleStateExampleContent(): ReactElement {
  const graphComponent = useGraphComponent()
  const [nodeColor, setNodeColor] = useState(initialNodeColor)
  const [metric, setMetric] = useState(0.65)
  const [selectedNodes, setSelectedNodes] = useState<INode[]>([])

  useEffect(() => {
    const timer = setInterval(() => {
      setMetric(Math.random())
    }, 1200)
    return (): void => {
      clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    const updateSelection = (): void => setSelectedNodes(graphComponent.selection.nodes.toArray())
    const inputMode = graphComponent.inputMode as GraphViewerInputMode
    const abortController = new AbortController()
    inputMode.addEventListener('multi-selection-finished', updateSelection, {
      signal: abortController.signal,
    })
    return (): void => abortController.abort()
  }, [graphComponent])

  const styleState: StyleState = { color: nodeColor, metric, selectedNodes }
  const propsProvider = usePropsProvider(styleState)
  const trafficPercent = Math.round(Math.min(Math.max(metric, 0), 1) * 100)

  const onInit = useCallback(
    (graphComponent: GraphComponent) => {
      initializeStyleStateGraph(graphComponent, propsProvider)
    },
    [propsProvider],
  )

  return (
    <div className="style-state-example">
      <div className="example-actions">
        <ColorPicker color={nodeColor} onChange={setNodeColor} />
        <span className="traffic-readout" aria-live="polite">
          Traffic: Server → User {trafficPercent}% load
        </span>
        <span className="hint">
          One shared state updates custom React node, label, and tooltip visuals.
        </span>
      </div>
      <GraphView onInit={onInit} className="graph-frame">
        <ToolTip content={StyleStateToolTip} contentProps={{ state: styleState }} />
      </GraphView>
    </div>
  )
}
