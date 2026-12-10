import { HtmlComponentNodeStyle } from '@yfiles/react-integration'
import { ServiceNodeState } from './NetworkTelemetryExample.tsx'
import {
  EdgeLabelPlacement,
  GraphComponent,
  GraphViewerInputMode,
  IEdgeStyle,
  ILabelStyle,
  INode,
  NinePositionsEdgeLabelModel,
  OrganicLayout,
  Rect,
  Size,
} from '@yfiles/yfiles'

export type Service = {
  id: string
  name: string
  description: string
  color?: string
}

export type ServiceConnection = { source: string; target: string }

export const services: Service[] = [
  { id: 'web', name: 'Web app', description: 'Browser client', color: '#f4c6d7' },
  { id: 'mobile', name: 'Mobile app', description: 'Mobile client', color: '#f4dfb5' },
  { id: 'api', name: 'API gateway', description: 'Routes requests to application services' },
  {
    id: 'auth',
    name: 'Auth service',
    description: 'Provides identity and access',
    color: '#d7c8f1',
  },
  { id: 'orders', name: 'Order service', description: 'Manages customer orders', color: '#c8e6c9' },
  { id: 'database', name: 'Database', description: 'Stores application data' },
]

export const connections: ServiceConnection[] = [
  { source: 'web', target: 'api' },
  { source: 'mobile', target: 'api' },
  { source: 'api', target: 'auth' },
  { source: 'api', target: 'orders' },
  { source: 'orders', target: 'database' },
]

export function createNetwork(
  graphComponent: GraphComponent,
  trafficLabelStyle: ILabelStyle,
  nodeStyle: HtmlComponentNodeStyle<Service, ServiceNodeState>,
  edgeStyle: IEdgeStyle,
): void {
  graphComponent.inputMode = new GraphViewerInputMode()
  const graph = graphComponent.graph
  graph.nodeDefaults.size = new Size(160, 76)
  graph.nodeDefaults.style = nodeStyle
  graph.edgeDefaults.style = edgeStyle
  graph.edgeDefaults.labels.style = trafficLabelStyle
  graph.edgeDefaults.labels.layoutParameter = NinePositionsEdgeLabelModel.CENTER_CENTERED

  const nodes = new Map<string, INode>()
  services.forEach((service, index) => {
    const node = graph.createNode({
      layout: new Rect((index % 3) * 220, Math.floor(index / 3) * 145, 160, 76),
      tag: service,
    })
    nodes.set(service.id, node)
  })

  for (const connection of connections) {
    const sourceNode = nodes.get(connection.source)
    const targetNode = nodes.get(connection.target)
    if (!sourceNode || !targetNode) continue
    const edgeId = `${connection.source}->${connection.target}`
    const edge = graph.createEdge({
      source: sourceNode,
      target: targetNode,
      tag: { ...connection, edgeId },
    })
    graph.addLabel({ owner: edge, text: '', tag: { edgeId } })
  }

  const apiNode = nodes.get('api')
  if (apiNode) graphComponent.selection.add(apiNode)
  graph.applyLayout(new OrganicLayout({ edgeLabelPlacement: EdgeLabelPlacement.INTEGRATED }))
  void graphComponent.fitGraphBounds()
}
