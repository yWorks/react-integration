import { type ReactElement, useCallback, useEffect, useRef } from 'react'
import {
  type GraphComponent,
  GraphViewerInputMode,
  HierarchicalLayout,
  type IGraph,
} from '@yfiles/yfiles'
import { GraphComponentProvider, GraphView, useGraphComponent } from '@yfiles/react-integration'
import { buildNeighborhoodGraph, configureGraph, type NeighborhoodNode } from './data.ts'

export type NeighborhoodViewProps = {
  selectedNodeId: string | null
  onSelectionChange: (nodeId: string | null) => void
  sourceGraph: IGraph | null
}

export function NeighborhoodView({
  selectedNodeId,
  onSelectionChange,
  sourceGraph,
}: NeighborhoodViewProps): ReactElement {
  return (
    <GraphComponentProvider>
      <NeighborhoodGraphContent
        selectedNodeId={selectedNodeId}
        onSelectionChange={onSelectionChange}
        sourceGraph={sourceGraph}
      />
    </GraphComponentProvider>
  )
}

function NeighborhoodGraphContent({
  selectedNodeId,
  onSelectionChange,
  sourceGraph,
}: NeighborhoodViewProps): ReactElement {
  const graphComponent = useGraphComponent()
  const isUpdatingSelection = useRef(false)

  const onInit = useCallback((graphComponent: GraphComponent): void => {
    configureGraph(graphComponent)
  }, [])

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
    if (!sourceGraph) return
    isUpdatingSelection.current = true
    try {
      graphComponent.selection.clear()
      const root = buildNeighborhoodGraph(sourceGraph, graphComponent.graph, selectedNodeId)
      if (root) {
        graphComponent.graph.applyLayout(
          new HierarchicalLayout({ layoutOrientation: 'left-to-right' }),
        )
        void graphComponent.fitGraphBounds()
        graphComponent.selection.nodes.add(root)
      }
    } finally {
      isUpdatingSelection.current = false
    }
  }, [graphComponent, sourceGraph, selectedNodeId])

  return (
    <GraphView onInit={onInit} className={'graph-frame'}>
      {!selectedNodeId && (
        <div className="neighborhood-empty">
          Select a node in either graph to inspect its neighborhood.
        </div>
      )}
    </GraphView>
  )
}
