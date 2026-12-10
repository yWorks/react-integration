import type { GraphComponent, GraphOverviewComponent } from '@yfiles/yfiles'

export interface ReactTestBridge {
  graphComponent: GraphComponent | null
}

declare global {
  interface Window {
    __yfilesReactTestBridge?: ReactTestBridge
    __overviewTest?: {
      graph: GraphComponent | null
      overview: GraphOverviewComponent | null
      secondGraph: GraphComponent | null
      secondOverview: GraphOverviewComponent | null
      initialized: number
      cleanedUp: number
      childCleanedUp: number
    }
  }
}
