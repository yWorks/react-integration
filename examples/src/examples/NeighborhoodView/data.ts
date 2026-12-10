import {
  ExteriorNodeLabelModel,
  type GraphComponent,
  GraphCopier,
  GraphViewerInputMode,
  type IGraph,
  INode,
  Neighborhood,
  Point,
  TraversalDirection,
} from '@yfiles/yfiles'
import { labelStyle, nodeStyle } from '../graph.ts'

export type NeighborhoodNode = {
  id: string
  name: string
  description: string
  color: string
}

export type NeighborhoodEdge = {
  source: string
  target: string
}

export const nodes: NeighborhoodNode[] = [
  {
    id: 'platform',
    name: 'Platform',
    description: 'Entry point for all clients',
    color: '#b9def0',
  },
  { id: 'web', name: 'Web app', description: 'Browser client', color: '#f4c6d7' },
  { id: 'mobile', name: 'Mobile app', description: 'Mobile client', color: '#f4dfb5' },
  { id: 'api', name: 'API gateway', description: 'Routes client requests', color: '#c8e6c9' },
  {
    id: 'auth',
    name: 'Auth service',
    description: 'Provides identity and access',
    color: '#d7c8f1',
  },
  { id: 'orders', name: 'Order service', description: 'Manages customer orders', color: '#b9def0' },
  { id: 'payments', name: 'Payments', description: 'Processes transactions', color: '#f4c6d7' },
  {
    id: 'inventory',
    name: 'Inventory',
    description: 'Tracks available products',
    color: '#f4dfb5',
  },
  { id: 'analytics', name: 'Analytics', description: 'Collects usage data', color: '#c8e6c9' },
  { id: 'database', name: 'Database', description: 'Stores application data', color: '#d7c8f1' },
  { id: 'cache', name: 'Cache', description: 'Speeds up frequent reads', color: '#b9def0' },
  {
    id: 'queue',
    name: 'Event queue',
    description: 'Delivers asynchronous events',
    color: '#f4c6d7',
  },
]

export const edges: NeighborhoodEdge[] = [
  { source: 'platform', target: 'web' },
  { source: 'platform', target: 'mobile' },
  { source: 'web', target: 'api' },
  { source: 'mobile', target: 'api' },
  { source: 'api', target: 'auth' },
  { source: 'api', target: 'orders' },
  { source: 'api', target: 'analytics' },
  { source: 'orders', target: 'payments' },
  { source: 'orders', target: 'inventory' },
  { source: 'orders', target: 'database' },
  { source: 'payments', target: 'queue' },
  { source: 'inventory', target: 'database' },
  { source: 'analytics', target: 'queue' },
  { source: 'auth', target: 'database' },
  { source: 'api', target: 'cache' },
  { source: 'cache', target: 'database' },
]

export function configureGraph(graphComponent: GraphComponent): void {
  graphComponent.inputMode = new GraphViewerInputMode()
  graphComponent.graph.nodeDefaults.style = nodeStyle
  graphComponent.graph.nodeDefaults.labels.style = labelStyle
  graphComponent.graph.nodeDefaults.labels.layoutParameter = ExteriorNodeLabelModel.BOTTOM
}

export function buildGraph(
  graph: IGraph,
  graphNodes: NeighborhoodNode[],
  graphEdges: NeighborhoodEdge[],
): void {
  const nodeMap = new Map<string, INode>()
  graphNodes.forEach((nodeData, index) => {
    const node = graph.createNodeAt(new Point(index * 100, index * 50), undefined, nodeData)
    graph.addLabel({ owner: node, text: nodeData.name, tag: nodeData })
    nodeMap.set(nodeData.id, node)
  })
  graphEdges.forEach((edge) => {
    const source = nodeMap.get(edge.source)
    const target = nodeMap.get(edge.target)
    if (source && target) {
      graph.createEdge(source, target)
    }
  })
}

export function findNode(graph: IGraph, nodeId: string | null): INode | null {
  if (!nodeId) return null
  return (
    graph.nodes.find((node) => (node.tag as NeighborhoodNode | undefined)?.id === nodeId) ?? null
  )
}

export function buildNeighborhoodGraph(
  sourceGraph: IGraph,
  targetGraph: IGraph,
  selectedNodeId: string | null,
): INode | null {
  targetGraph.clear()
  const startNode = findNode(sourceGraph, selectedNodeId)
  if (!startNode) return null

  const result = new Neighborhood({
    startNodes: [startNode],
    maximumDistance: 1,
    traversalDirection: TraversalDirection.UNDIRECTED,
  }).run(sourceGraph)
  const neighborhoodNodes = new Set<INode>([startNode, ...result.neighbors])

  new GraphCopier().copy(
    sourceGraph,
    targetGraph,
    (item) => !(item instanceof INode) || neighborhoodNodes.has(item),
  )

  return findNode(targetGraph, selectedNodeId)
}
