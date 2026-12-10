import { type ReactElement, useCallback, useMemo, useState } from 'react'
import {
  ExteriorNodeLabelModel,
  type GraphComponent,
  GraphEditorInputMode,
  HierarchicalLayout,
  type ILayoutAlgorithm,
} from '@yfiles/yfiles'
import { GraphComponentProvider, GraphView, useGraphComponent } from '@yfiles/react-integration'
import { type JsonGraphData, type JsonNode, useJsonDataSource } from './JsonDataSource.tsx'
import { JsonViewer } from './JsonViewer.tsx'
import { labelStyle, nodeStyle } from '../graph.ts'
import '../shared.css'
import './EditorExample.css'

const initialData: JsonGraphData = {
  nodes: [
    { id: 'start', name: 'Start' },
    { id: 'fetch', name: 'Fetch Data' },
    { id: 'transform', name: 'Transform Data' },
    { id: 'validate', name: 'Validate Output' },
    { id: 'publish', name: 'Publish Result' },
  ],
  edges: [
    { id: 'e1', source: 'start', target: 'fetch' },
    { id: 'e2', source: 'fetch', target: 'transform' },
    { id: 'e3', source: 'transform', target: 'validate' },
    { id: 'e4', source: 'validate', target: 'publish' },
  ],
}

export function EditorExample(): ReactElement {
  return (
    <GraphComponentProvider>
      <EditorExampleContent />
    </GraphComponentProvider>
  )
}

function EditorExampleContent(): ReactElement {
  const graphComponent = useGraphComponent()
  const [graphData, setGraphData] = useState<JsonGraphData>(initialData)

  const onInit = useCallback((initializedGraphComponent: GraphComponent) => {
    initializedGraphComponent.inputMode = new GraphEditorInputMode({
      allowCreateNode: true,
      allowCreateEdge: true,
    })
    initializedGraphComponent.graph.nodeDefaults.style = nodeStyle
    initializedGraphComponent.graph.nodeDefaults.labels.style = labelStyle
    initializedGraphComponent.graph.nodeDefaults.labels.layoutParameter =
      ExteriorNodeLabelModel.BOTTOM
  }, [])

  const addNode = useCallback((): void => {
    setGraphData((prev) => {
      const nextId = `node-${Date.now().toString().slice(-4)}`
      const newNode: JsonNode = {
        id: nextId,
        name: `Node ${prev.nodes.length + 1}`,
      }
      const newEdges = [...prev.edges]
      if (prev.nodes.length > 0) {
        const randomTargetIndex = Math.floor(Math.random() * prev.nodes.length)
        newEdges.push({
          id: `e-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 1000)}`,
          source: prev.nodes[randomTargetIndex].id,
          target: newNode.id,
        })
      }
      return {
        nodes: [...prev.nodes, newNode],
        edges: newEdges,
      }
    })
  }, [])

  const addEdge = useCallback((): void => {
    if (graphData.nodes.length < 2) return
    setGraphData((prev) => {
      const sourceIdx = Math.floor(Math.random() * prev.nodes.length)
      let targetIdx = Math.floor(Math.random() * prev.nodes.length)
      if (sourceIdx === targetIdx) {
        targetIdx = (targetIdx + 1) % prev.nodes.length
      }
      const source = prev.nodes[sourceIdx].id
      const target = prev.nodes[targetIdx].id

      return {
        ...prev,
        edges: [
          ...prev.edges,
          {
            id: `e-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 1000)}`,
            source,
            target,
          },
        ],
      }
    })
  }, [graphData.nodes.length])

  const removeNode = useCallback((): void => {
    if (!graphComponent) return
    const selectedNodes = Array.from(graphComponent.selection.nodes)
    if (selectedNodes.length > 0) {
      for (const node of selectedNodes) {
        if (graphComponent.graph.contains(node)) {
          graphComponent.graph.remove(node)
        }
      }
      return
    }

    if (graphData.nodes.length > 0) {
      // Fallback: remove last node if nothing selected
      const lastNode = graphData.nodes[graphData.nodes.length - 1]
      setGraphData((prev) => ({
        nodes: prev.nodes.slice(0, -1),
        edges: prev.edges.filter((e) => e.source !== lastNode.id && e.target !== lastNode.id),
      }))
    }
  }, [graphComponent, graphData.nodes])

  const removeEdge = useCallback((): void => {
    if (!graphComponent) return
    const selectedEdges = Array.from(graphComponent.selection.edges)
    if (selectedEdges.length > 0) {
      for (const edge of selectedEdges) {
        if (graphComponent.graph.contains(edge)) {
          graphComponent.graph.remove(edge)
        }
      }
      return
    }

    if (graphData.edges.length > 0) {
      // Fallback: remove last edge if nothing selected
      setGraphData((prev) => ({
        ...prev,
        edges: prev.edges.slice(0, -1),
      }))
    }
  }, [graphComponent, graphData.edges])

  const resetData = useCallback((): void => {
    setGraphData({
      nodes: [...initialData.nodes],
      edges: [...initialData.edges],
    })
  }, [])

  const layout = useMemo<ILayoutAlgorithm>(() => {
    return new HierarchicalLayout({
      layoutOrientation: 'top-to-bottom',
      minimumLayerDistance: 35,
    })
  }, [])

  // use the custom hook directly in the component managing state & graph
  useJsonDataSource({
    data: graphData,
    onDataChange: setGraphData,
    layout,
  })

  return (
    <>
      <div className="example-actions">
        <button onClick={addNode}>Add node</button>
        <button onClick={addEdge} disabled={graphData.nodes.length < 2}>
          Add edge
        </button>
        <button className="secondary" onClick={removeNode} disabled={graphData.nodes.length === 0}>
          Remove node
        </button>
        <button className="secondary" onClick={removeEdge} disabled={graphData.edges.length === 0}>
          Remove edge
        </button>
        <button className="secondary" onClick={resetData}>
          Reset
        </button>
        <span className="hint">
          Graph changes, both via the buttons and interactive, update the JSON data in real time.
        </span>
      </div>

      <div className="state-layout">
        <GraphView onInit={onInit} className="graph-frame"></GraphView>

        <aside className="json-panel">
          <h3>JSON Data</h3>
          <div className="json-stats">
            <span className="json-badge">{graphData.nodes.length} nodes</span>
            <span className="json-badge">{graphData.edges.length} edges</span>
          </div>
          <JsonViewer graphData={graphData} />
        </aside>
      </div>
    </>
  )
}
