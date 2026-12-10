import { Rect, type GraphComponent, type INode } from '@yfiles/yfiles'
import { useState, type ReactElement } from 'react'
import { GraphComponentProvider, GraphView, HtmlComponentNodeStyle, useGraphComponent, usePropsProvider, type NodeComponentProps, type PropsProvider } from '../../index.ts'

type PropsState = {
  graph: GraphComponent | null
  node: INode | null
  tag: { name: string }
  provider: PropsProvider<{ value: string }> | null
  firstProvider: PropsProvider<{ value: string }> | null
  invalidations: number
}

declare global {
  interface Window { __propsTest: PropsState }
}

const state: PropsState = { graph: null, node: null, tag: { name: 'unchanged' }, provider: null, firstProvider: null, invalidations: 0 }
window.__propsTest = state

function Node({ tag, value }: NodeComponentProps<{ name: string }, { value: string }>): ReactElement {
  return <div data-testid="props-node">{tag.name}: {value}</div>
}

function Content(): ReactElement {
  const graph = useGraphComponent()
  const [value, setValue] = useState('alpha')
  const provider = usePropsProvider({ value })
  state.provider = provider
  state.firstProvider ??= provider
  if (!state.graph) {
    state.graph = graph
    const invalidate = graph.graph.invalidateDisplays.bind(graph.graph)
    graph.graph.invalidateDisplays = (): void => {
      state.invalidations++
      invalidate()
    }
  }
  return (
    <>
      <button onClick={() => setValue('beta')}>Update props</button>
      <GraphView style={{ width: 400, height: 300 }} onInit={(component) => {
        component.graph.nodeDefaults.style = new HtmlComponentNodeStyle({ component: Node, propsProvider: provider })
        state.node = component.graph.createNode({ layout: new Rect(0, 0, 150, 70), tag: state.tag })
        component.fitGraphBounds()
      }} />
    </>
  )
}

export default function PropsScenario(): ReactElement {
  return <GraphComponentProvider><Content /></GraphComponentProvider>
}