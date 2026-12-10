import { type ReactElement, useState } from 'react'
import { GraphComponentProvider } from '@yfiles/react-integration'
import { DataDrivenGraph, type Edge, type Node } from './DataDrivenGraph.tsx'
import dataset from './data.json'

export function DataDrivenGraphExample(): ReactElement {
  const [graphData, setGraphData] = useState<{ nodes: Node[]; edges: Edge[] }>(() => ({
    nodes: dataset.nodes,
    edges: dataset.edges,
  }))
  const hasSecurityNotification = graphData.nodes.some(
    (node) => node.id === 'security-notification',
  )

  const toggleSecurityNotification = (): void => {
    setGraphData((currentData) => {
      if (currentData.nodes.some((node) => node.id === 'security-notification')) {
        return {
          nodes: currentData.nodes.filter((node) => node.id !== 'security-notification'),
          edges: currentData.edges.filter(
            (edge) =>
              edge.source !== 'security-notification' && edge.target !== 'security-notification',
          ),
        }
      }

      return {
        nodes: [
          ...currentData.nodes,
          { id: 'security-notification', name: 'Notify security team' },
        ],
        edges: [
          ...currentData.edges,
          { source: 'incident', target: 'security-notification' },
          { source: 'security-notification', target: 'review' },
        ],
      }
    })
  }

  return (
    <GraphComponentProvider>
      <div className="example-actions">
        <button onClick={toggleSecurityNotification}>
          {hasSecurityNotification ? 'Remove security notification' : 'Add security notification'}
        </button>
        <span className="hint">
          Update the workflow by changing its data; the graph follows automatically.
        </span>
      </div>
      <DataDrivenGraph nodes={graphData.nodes} edges={graphData.edges} />
    </GraphComponentProvider>
  )
}
