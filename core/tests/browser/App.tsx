import { GraphEditorInputMode, Rect, type GraphComponent } from '@yfiles/yfiles'
import { useCallback, useState } from 'react'
import type { ReactElement } from 'react'
import { GraphView } from '../../index.ts'

export default function App(): ReactElement {
  const [isMounted, setIsMounted] = useState(true)
  const [status, setStatus] = useState('Initializing graph')
  const [nodeCount, setNodeCount] = useState(0)

  const onInit = useCallback((graphComponent: GraphComponent) => {
    graphComponent.inputMode = new GraphEditorInputMode()
    graphComponent.graph.createNode({
      layout: new Rect(60, 60, 100, 50),
      tag: { id: 'smoke-node' },
    })
    setNodeCount(graphComponent.graph.nodes.size)
    setStatus('Graph ready')
    window.__yfilesReactTestBridge = { graphComponent }
  }, [])

  return (
    <main>
      <h1>React browser test harness</h1>
      <p data-testid="graph-status" role="status">
        {status}
      </p>
      <p>
        Node count: <output data-testid="graph-node-count">{nodeCount}</output>
      </p>
      <button
        type="button"
        onClick={() => {
          setIsMounted((mounted) => !mounted)
          setStatus(isMounted ? 'Graph unmounted' : 'Initializing graph')
        }}
      >
        {isMounted ? 'Unmount graph' : 'Mount graph'}
      </button>
      <div data-testid="graph-host">
        {isMounted && (
          <GraphView
            className="graph-host-element"
            onInit={onInit}
            style={{ width: '640px', height: '480px' }}
          />
        )}
      </div>
    </main>
  )
}
