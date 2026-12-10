import { type ReactElement, useState } from 'react'
import type { IGraph } from '@yfiles/yfiles'
import { nodes } from './data.ts'
import { MainView } from './MainView.tsx'
import { NeighborhoodView } from './NeighborhoodView.tsx'
import '../shared.css'
import './NeighborhoodViewExample.css'

export function NeighborhoodViewExample(): ReactElement {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('api')
  const [sourceGraph, setSourceGraph] = useState<IGraph | null>(null)
  const selectedNode = nodes.find((node) => node.id === selectedNodeId)

  return (
    <div className="neighborhood-example">
      <div className="example-actions">
        <span className="traffic-readout">
          Shared selection: {selectedNode ? selectedNode.name : 'none'}
        </span>
        <span className="hint">Select nodes in either graph to update both views.</span>
      </div>
      <div className="neighborhood-layout">
        <section className="neighborhood-panel">
          <div className="neighborhood-panel-heading">
            <span className="eyebrow">Main graph</span>
            <h3>All services</h3>
          </div>
          <MainView
            selectedNodeId={selectedNodeId}
            onSelectionChange={setSelectedNodeId}
            onGraphReady={setSourceGraph}
          />
        </section>
        <section className="neighborhood-panel">
          <div className="neighborhood-panel-heading">
            <span className="eyebrow">Neighborhood graph</span>
            <h3>{selectedNode ? `${selectedNode.name} and neighbors` : 'No node selected'}</h3>
          </div>
          <NeighborhoodView
            selectedNodeId={selectedNodeId}
            onSelectionChange={setSelectedNodeId}
            sourceGraph={sourceGraph}
          />
        </section>
      </div>
    </div>
  )
}
