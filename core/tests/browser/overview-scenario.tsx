import { Point, Rect, type GraphComponent, type GraphOverviewComponent } from '@yfiles/yfiles'
import { useEffect, useState, type ReactElement } from 'react'
import { GraphOverview, GraphView } from '../../index.ts'

const state = {
  graph: null as GraphComponent | null,
  overview: null as GraphOverviewComponent | null,
  secondGraph: null as GraphComponent | null,
  secondOverview: null as GraphOverviewComponent | null,
  initialized: 0,
  cleanedUp: 0,
  childCleanedUp: 0,
}
window.__overviewTest = state

function OverviewChild(): ReactElement {
  useEffect(
    () => (): void => {
      state.childCleanedUp++
    },
    [],
  )
  return (
    <button type="button" data-testid="overview-action">
      Overview action
    </button>
  )
}

export default function OverviewScenario(): ReactElement {
  const [visible, setVisible] = useState(true)
  return (
    <main>
      <button type="button" onClick={() => setVisible((value) => !value)}>
        {visible ? 'Unmount overview' : 'Mount overview'}
      </button>
      <button
        type="button"
        onClick={() => {
          if (state.graph) {
            state.graph.zoom *= 2
            state.graph.center = new Point(180, 120)
          }
        }}
      >
        Zoom and pan
      </button>
      <GraphView
        style={{ width: 640, height: 480 }}
        onInit={(graph) => {
          state.graph = graph
          graph.graph.createNode({ layout: new Rect(0, 0, 80, 60) })
          graph.graph.createNode({ layout: new Rect(500, 300, 80, 60) })
          graph.fitGraphBounds()
        }}
      >
        {visible && (
          <GraphOverview
            className="overview-host"
            style={{ width: 240, height: 180 }}
            onInit={(overview) => {
              state.overview = overview
              state.initialized++
              const cleanUp = overview.cleanUp.bind(overview)
              overview.cleanUp = (): void => {
                state.cleanedUp++
                cleanUp()
              }
            }}
          >
            <OverviewChild />
          </GraphOverview>
        )}
      </GraphView>
      <GraphView
        style={{ width: 400, height: 400 }}
        onInit={(graph) => {
          state.secondGraph = graph
        }}
      >
        <GraphOverview
          className="second-overview"
          onInit={(overview) => {
            state.secondOverview = overview
          }}
        />
      </GraphView>
    </main>
  )
}
