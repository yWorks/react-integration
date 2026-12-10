import { type ReactElement, useCallback, useEffect, useMemo } from 'react'
import {
  ExteriorNodeLabelModel,
  GraphBuilder,
  type GraphComponent,
  GraphViewerInputMode,
  HierarchicalLayout,
  type ILayoutAlgorithm,
} from '@yfiles/yfiles'
import { GraphView, useGraphComponent } from '@yfiles/react-integration'
import { labelStyle, nodeStyle } from '../graph.ts'

export type Node = {
  id: string
  name: string
}

export type Edge = {
  source: string
  target: string
}

export type DataDrivenGraphProps = {
  nodes: Node[]
  edges: Edge[]
}

export function DataDrivenGraph({ nodes, edges }: DataDrivenGraphProps): ReactElement {
  const graphComponent = useGraphComponent()

  const graphBuilder = useMemo(() => {
    const builder = new GraphBuilder(graphComponent.graph)
    const nodesSource = builder.createNodesSource<Node>([], 'id')
    nodesSource.nodeCreator.createLabelBinding((node) => node.name)
    const edgesSource = builder.createEdgesSource<Edge>([], 'source', 'target')
    builder.buildGraph()
    return { builder, nodesSource, edgesSource }
  }, [graphComponent])

  const layout = useMemo<ILayoutAlgorithm>(
    () => new HierarchicalLayout({ minimumLayerDistance: 50, nodeDistance: 28 }),
    [],
  )

  useEffect(() => {
    graphBuilder.builder.setData(graphBuilder.nodesSource, nodes)
    graphBuilder.builder.setData(graphBuilder.edgesSource, edges)
    graphBuilder.builder.updateGraph()
    if (graphComponent.graph.nodes.size > 0) {
      void graphComponent.applyLayoutAnimated(layout)
    }
  }, [nodes, edges, graphBuilder, graphComponent, layout])

  const onInit = useCallback((component: GraphComponent): void => {
    component.inputMode = new GraphViewerInputMode()
    component.graph.nodeDefaults.style = nodeStyle
    component.graph.nodeDefaults.labels.style = labelStyle
    component.graph.nodeDefaults.labels.layoutParameter = ExteriorNodeLabelModel.BOTTOM
  }, [])

  return <GraphView onInit={onInit} className="graph-frame" />
}
