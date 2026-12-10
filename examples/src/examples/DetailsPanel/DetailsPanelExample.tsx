import { type ReactElement, useCallback, useEffect, useState } from 'react'
import { GraphViewerInputMode, type GraphComponent, type INode } from '@yfiles/yfiles'
import { GraphComponentProvider, GraphView, useGraphComponent } from '@yfiles/react-integration'
import { populateDemoGraph } from '../graph.ts'
import '../shared.css'
import './DetailsPanelExample.css'

function NodeDetails({ node }: { node: INode | null }): ReactElement {
  if (!node)
    return (
      <aside className="details empty">
        <span className="eyebrow">Selection</span>
        <h2>Select a node</h2>
        <p>Click a node in the graph to inspect its details here.</p>
      </aside>
    )
  return (
    <aside className="details">
      <span className="eyebrow">Selected node</span>
      <h2>{node.tag?.name}</h2>
      <p>{node.tag?.description}</p>
      <dl>
        <dt>Position</dt>
        <dd>
          {node.layout.x.toFixed(0)}, {node.layout.y.toFixed(0)}
        </dd>
        <dt>Labels</dt>
        <dd>{node.labels.size}</dd>
      </dl>
    </aside>
  )
}

export function DetailsPanelExample(): ReactElement {
  return (
    <GraphComponentProvider>
      <DetailsPanelExampleContent />
    </GraphComponentProvider>
  )
}

function DetailsPanelExampleContent(): ReactElement {
  const graphComponent = useGraphComponent()
  const [selectedNode, setSelectedNode] = useState<INode | null>(null)

  const onInit = useCallback((graphComponent: GraphComponent) => {
    populateDemoGraph(graphComponent)
  }, [])

  useEffect(() => {
    const updateSelection = (): void =>
      setSelectedNode(graphComponent.selection.nodes.at(0) ?? null)
    const abortController = new AbortController()
    ;(graphComponent.inputMode as GraphViewerInputMode).addEventListener(
      'multi-selection-finished',
      updateSelection,
      { signal: abortController.signal },
    )
    updateSelection()
    return (): void => abortController.abort()
  }, [graphComponent])

  return (
    <div className="state-layout">
      <GraphView onInit={onInit} className="graph-frame" />
      <NodeDetails node={selectedNode} />
    </div>
  )
}
