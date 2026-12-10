import { type ReactElement, useCallback, useEffect, useRef, useState } from 'react'
import {
  type GraphComponent,
  GraphViewerInputMode,
  HierarchicalLayout,
  type IGraph,
} from '@yfiles/yfiles'
import { GraphComponentProvider, GraphView, useGraphComponent } from '@yfiles/react-integration'
import {
  buildGraph,
  configureGraph,
  edges,
  findNode,
  type NeighborhoodNode,
  nodes,
} from './data.ts'

export type MainViewProps = {
  selectedNodeId: string | null
  onSelectionChange: (nodeId: string | null) => void
  onGraphReady: (graph: IGraph) => void
}

export function MainView({
  selectedNodeId,
  onSelectionChange,
  onGraphReady,
}: MainViewProps): ReactElement {
  return (
    <GraphComponentProvider>
      <MainViewContent
        selectedNodeId={selectedNodeId}
        onSelectionChange={onSelectionChange}
        onGraphReady={onGraphReady}
      />
    </GraphComponentProvider>
  )
}

function MainViewContent({
  selectedNodeId,
  onSelectionChange,
  onGraphReady,
}: MainViewProps): ReactElement {
  const graphComponent = useGraphComponent()
  const isUpdatingSelection = useRef(false)
  const [initialized, setInitialized] = useState(false)

  const onInit = useCallback(
    (initializedGraphComponent: GraphComponent): void => {
      configureGraph(initializedGraphComponent)
      buildGraph(initializedGraphComponent.graph, nodes, edges)
      initializedGraphComponent.graph.applyLayout(
        new HierarchicalLayout({ layoutOrientation: 'left-to-right' }),
      )
      void initializedGraphComponent.fitGraphBounds()
      onGraphReady(initializedGraphComponent.graph)
      setInitialized(true)
    },
    [onGraphReady],
  )

  const updateGlobalSelection = useCallback((): void => {
    if (isUpdatingSelection.current) return
    const selectedNode = graphComponent.selection.nodes.at(0)
    onSelectionChange(selectedNode ? (selectedNode.tag as NeighborhoodNode).id : null)
  }, [graphComponent, onSelectionChange])

  useEffect(() => {
    const abortController = new AbortController()
    ;(graphComponent.inputMode as GraphViewerInputMode).addEventListener(
      'multi-selection-finished',
      updateGlobalSelection,
      {
        signal: abortController.signal,
      },
    )
    return (): void => abortController.abort()
  }, [graphComponent, updateGlobalSelection])

  useEffect(() => {
    if (!initialized) return
    isUpdatingSelection.current = true
    try {
      graphComponent.selection.clear()
      const node = findNode(graphComponent.graph, selectedNodeId)
      if (node) {
        graphComponent.selection.nodes.add(node)
      }
    } finally {
      isUpdatingSelection.current = false
    }
  }, [graphComponent, initialized, selectedNodeId])

  return <GraphView onInit={onInit} className={'graph-frame'} />
}
