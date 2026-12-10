import { useEffect, useRef } from 'react'
import {
  HierarchicalLayout,
  type IEdge,
  type IGraph,
  type ILayoutAlgorithm,
  type INode,
} from '@yfiles/yfiles'
import { useGraphComponent } from '@yfiles/react-integration'

export type JsonNode = {
  id: string
  name: string
}

export type JsonEdge = {
  id: string
  source: string
  target: string
}

export type JsonGraphData = {
  nodes: JsonNode[]
  edges: JsonEdge[]
}

export type JsonDataSourceOptions = {
  data: JsonGraphData
  onDataChange?: (data: JsonGraphData) => void
  layout?: ILayoutAlgorithm
  animated?: boolean
}

const defaultLayout = new HierarchicalLayout({
  layoutOrientation: 'top-to-bottom',
  minimumLayerDistance: 30,
})

function serializeGraph(graph: IGraph): JsonGraphData {
  const nodes: JsonNode[] = []
  for (const node of graph.nodes) {
    const existingTag = (node.tag ?? {}) as Partial<JsonNode>
    const id = existingTag.id ?? String(nodes.length + 1)
    const labelText = node.labels.at(0)?.text
    const name = labelText ?? existingTag.name ?? `Node ${id}`
    nodes.push({
      id,
      name,
    })
  }

  const edges: JsonEdge[] = []
  for (const edge of graph.edges) {
    const existingTag = (edge.tag ?? {}) as Partial<JsonEdge>
    const id = existingTag.id ?? `edge-${edges.length + 1}`
    const source = edge.sourceNode?.tag?.id ?? ''
    const target = edge.targetNode?.tag?.id ?? ''
    edges.push({
      id,
      source,
      target,
    })
  }

  return { nodes, edges }
}

export function useJsonDataSource({
  data,
  onDataChange,
  layout = defaultLayout,
  animated = true,
}: JsonDataSourceOptions): void {
  const graphComponent = useGraphComponent()
  const isSyncingDataToGraph = useRef(false)
  const lastEmittedDataRef = useRef<JsonGraphData | null>(null)
  const onDataChangeRef = useRef(onDataChange)
  useEffect(() => {
    onDataChangeRef.current = onDataChange
  })

  // Register graph listeners to capture interactive creation/removal of nodes and edges
  useEffect(() => {
    const graph = graphComponent.graph
    let updateScheduled = false

    const handleGraphChange = (): void => {
      if (isSyncingDataToGraph.current) return

      if (!updateScheduled) {
        updateScheduled = true
        queueMicrotask(() => {
          updateScheduled = false
          if (isSyncingDataToGraph.current || !graphComponent) return
          const serialized = serializeGraph(graphComponent.graph)
          lastEmittedDataRef.current = serialized
          onDataChangeRef.current?.(serialized)
        })
      }
    }

    const onNodeCreated = (evt: { item: INode }): void => {
      if (isSyncingDataToGraph.current) return
      const node = evt.item
      if (!node.tag || node.tag.id === undefined) {
        const id = `node-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 1000)}`
        const name = `Node ${id}`
        node.tag = { id, name }
        if (node.labels.size === 0) {
          graph.addLabel(node, name)
        }
      }
      handleGraphChange()
    }

    const onEdgeCreated = (evt: { item: IEdge }): void => {
      if (isSyncingDataToGraph.current) return
      const edge = evt.item
      if (!edge.tag || edge.tag.id === undefined || edge.tag.source === undefined) {
        const id = `edge-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 1000)}`
        const sourceId = edge.sourceNode?.tag?.id ?? ''
        const targetId = edge.targetNode?.tag?.id ?? ''
        edge.tag = { id, source: sourceId, target: targetId } satisfies JsonEdge
      }
      handleGraphChange()
    }

    const onNodeRemoved = (): void => {
      handleGraphChange()
    }

    const onEdgeRemoved = (): void => {
      handleGraphChange()
    }

    const onLabelTextChanged = (evt: unknown): void => {
      if (isSyncingDataToGraph.current) return
      // If a node label changed, keep tag in sync
      const eventObj = evt as { item?: { owner?: INode }; newValue?: string }
      const label = eventObj.item
      if (label?.owner && label.owner.tag && eventObj.newValue !== undefined) {
        label.owner.tag = {
          ...label.owner.tag,
          name: eventObj.newValue,
        }
      }
      handleGraphChange()
    }

    graph.addEventListener('node-created', onNodeCreated)
    graph.addEventListener('node-removed', onNodeRemoved)
    graph.addEventListener('edge-created', onEdgeCreated)
    graph.addEventListener('edge-removed', onEdgeRemoved)
    ;(
      graph as unknown as {
        addEventListener: (event: string, listener: (evt: unknown) => void) => void
      }
    ).addEventListener('label-text-changed', onLabelTextChanged)

    return (): void => {
      graph.removeEventListener('node-created', onNodeCreated)
      graph.removeEventListener('node-removed', onNodeRemoved)
      graph.removeEventListener('edge-created', onEdgeCreated)
      graph.removeEventListener('edge-removed', onEdgeRemoved)
      ;(
        graph as unknown as {
          removeEventListener: (event: string, listener: (evt: unknown) => void) => void
        }
      ).removeEventListener('label-text-changed', onLabelTextChanged)
    }
  }, [graphComponent])

  // Synchronize data changes to the graph (diff-based)
  useEffect(() => {
    if (!graphComponent) return

    // If the data is identical reference to what we just emitted from graph events, skip graph mutation
    if (lastEmittedDataRef.current && data === lastEmittedDataRef.current) {
      lastEmittedDataRef.current = null
      return
    }

    const graph = graphComponent.graph

    // Build lookup maps for current graph elements
    const existingNodeMap = new Map<string, INode>()
    for (const node of graph.nodes) {
      const id = String(node.tag?.id ?? '')
      if (id) {
        existingNodeMap.set(id, node)
      }
    }

    const desiredNodeMap = new Map<string, JsonNode>()
    for (const nodeData of data.nodes) {
      desiredNodeMap.set(nodeData.id, nodeData)
    }

    // Determine nodes to add, remove, or update
    const nodesToAdd = data.nodes.filter((n) => !existingNodeMap.has(n.id))
    const nodesToRemove = Array.from(graph.nodes).filter(
      (n) => !desiredNodeMap.has(String(n.tag?.id ?? '')),
    )

    // Build edge lookup map (by edge id if present, otherwise by source-target fallback)
    const existingEdgeMap = new Map<string, IEdge>()
    const untaggedExistingEdges: IEdge[] = []
    for (const edge of graph.edges) {
      if (edge.tag?.id !== undefined) {
        existingEdgeMap.set(String(edge.tag.id), edge)
      } else {
        untaggedExistingEdges.push(edge)
      }
    }

    const desiredEdgeMap = new Map<string, JsonEdge>()
    for (const edgeData of data.edges) {
      desiredEdgeMap.set(edgeData.id, edgeData)
    }

    const matchedExistingEdges = new Set<IEdge>()
    const edgesToAdd: JsonEdge[] = []
    let edgesUpdated = false

    for (const desiredEdge of data.edges) {
      const edgeId = desiredEdge.id
      const existingEdge = existingEdgeMap.get(edgeId)
      if (existingEdge) {
        matchedExistingEdges.add(existingEdge)
        if (existingEdge.tag !== desiredEdge) {
          existingEdge.tag = desiredEdge
          edgesUpdated = true
        }
      } else {
        // Fallback for untagged edges if any
        const src = desiredEdge.source
        const tgt = desiredEdge.target
        const fallback = untaggedExistingEdges.find((e) => {
          if (matchedExistingEdges.has(e)) return false
          const eSrc = String(e.sourceNode?.tag?.id ?? '')
          const eTgt = String(e.targetNode?.tag?.id ?? '')
          return eSrc === src && eTgt === tgt
        })
        if (fallback) {
          matchedExistingEdges.add(fallback)
          if (fallback.tag !== desiredEdge) {
            fallback.tag = desiredEdge
            edgesUpdated = true
          }
        } else {
          edgesToAdd.push(desiredEdge)
        }
      }
    }

    const edgesToRemove = Array.from(graph.edges).filter((e) => !matchedExistingEdges.has(e))

    // Check if any node labels or tags need update
    let nodesUpdated = false
    for (const [id, nodeData] of desiredNodeMap.entries()) {
      const node = existingNodeMap.get(id)
      if (node) {
        if (node.tag !== nodeData) {
          node.tag = nodeData
          nodesUpdated = true
        }
        const desiredLabel = nodeData.name
        const currentLabel = node.labels.at(0)
        if (currentLabel) {
          if (currentLabel.text !== desiredLabel) {
            graph.setLabelText(currentLabel, desiredLabel)
            nodesUpdated = true
          }
        } else if (desiredLabel) {
          graph.addLabel(node, desiredLabel)
          nodesUpdated = true
        }
      }
    }

    const hasStructuralChanges =
      nodesToAdd.length > 0 ||
      nodesToRemove.length > 0 ||
      edgesToAdd.length > 0 ||
      edgesToRemove.length > 0

    // Only update graph if necessary
    if (!hasStructuralChanges && !nodesUpdated && !edgesUpdated && graph.nodes.size > 0) {
      return
    }

    isSyncingDataToGraph.current = true

    // Apply removals
    for (const edge of edgesToRemove) {
      if (graph.contains(edge)) {
        graph.remove(edge)
      }
    }
    for (const node of nodesToRemove) {
      if (graph.contains(node)) {
        graph.remove(node)
      }
    }

    // Apply additions
    const createdNodesMap = new Map<string, INode>(existingNodeMap)
    for (const nodeData of nodesToAdd) {
      const node = graph.createNode({
        tag: nodeData,
      })
      if (nodeData.name) {
        graph.addLabel(node, nodeData.name)
      }
      createdNodesMap.set(nodeData.id, node)
    }

    for (const edgeData of edgesToAdd) {
      const sourceNode = createdNodesMap.get(edgeData.source)
      const targetNode = createdNodesMap.get(edgeData.target)
      if (sourceNode && targetNode && graph.contains(sourceNode) && graph.contains(targetNode)) {
        graph.createEdge({
          source: sourceNode,
          target: targetNode,
          tag: edgeData,
        })
      }
    }

    isSyncingDataToGraph.current = false

    // Apply layout if structure changed
    if (hasStructuralChanges && layout && graph.nodes.size > 0) {
      if (animated) {
        void graphComponent.applyLayoutAnimated(layout)
      } else {
        graphComponent.graph.applyLayout(layout)
        void graphComponent.fitGraphBounds()
      }
    } else if (graph.nodes.size > 0 && !hasStructuralChanges) {
      graphComponent.invalidate()
    } else {
      void graphComponent.fitGraphBounds()
    }
  }, [data, graphComponent, layout, animated])
}
