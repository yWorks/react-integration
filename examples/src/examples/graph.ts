import {
  ExteriorNodeLabelModel,
  type GraphComponent,
  LabelStyle,
  Point,
  ShapeNodeStyle,
} from '@yfiles/yfiles'

export type DemoTag = { name: string; color: string; description?: string; progress?: number }

export const nodeStyle = new ShapeNodeStyle({ shape: 'squircle', cssClass: 'node' })
export const labelStyle = new LabelStyle({
  shape: 'round-rectangle',
  cssClass: 'label',
  backgroundFill: 'white',
  padding: [3, 5],
})

export function populateDemoGraph(graphComponent: GraphComponent): void {
  const graph = graphComponent.graph
  graph.nodeDefaults.style = nodeStyle
  graph.nodeDefaults.labels.style = labelStyle
  graph.nodeDefaults.labels.layoutParameter = ExteriorNodeLabelModel.BOTTOM
  const node1Tag = { name: 'Design', color: '#b9def0', description: 'A styled HTML node' }
  const node2Tag = { name: 'React', color: '#f4c6d7', description: 'Connected to the first node' }
  const node1 = graph.createNodeAt(new Point(0, 0), undefined, node1Tag)
  const node2 = graph.createNodeAt(new Point(230, 110), undefined, node2Tag)
  graph.addLabel({
    owner: node1,
    text: node1Tag.name,
    tag: node1Tag,
  })
  graph.addLabel({
    owner: node2,
    text: node2Tag.name,
    tag: node2Tag,
  })
  graph.createEdge(node1, node2)
  graphComponent.fitGraphBounds()
}
