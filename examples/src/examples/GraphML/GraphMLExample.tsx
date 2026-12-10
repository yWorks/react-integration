import { type ChangeEvent, type ReactElement, useCallback, useRef } from 'react'
import { type GraphComponent, GraphEditorInputMode, Point, Size } from '@yfiles/yfiles'
import { GraphComponentProvider, GraphView, useGraphComponent } from '@yfiles/react-integration'
import { componentNodeStyle } from './ComponentNodeStyle.tsx'
import { componentLabelStyle } from './ComponentLabelStyle.tsx'
import { createGraphMLIOHandler } from './createGraphMLIOHandler.ts'

export function GraphMLExample(): ReactElement {
  return (
    <GraphComponentProvider>
      <GraphMLExampleContent />
    </GraphComponentProvider>
  )
}

function GraphMLExampleContent(): ReactElement {
  const graphComponent = useGraphComponent()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const onInit = useCallback((initializedGraphComponent: GraphComponent) => {
    initializedGraphComponent.inputMode = new GraphEditorInputMode()

    const graph = initializedGraphComponent.graph
    graph.nodeDefaults.style = componentNodeStyle
    graph.nodeDefaults.size = new Size(120, 50)
    graph.nodeDefaults.labels.style = componentLabelStyle
    graph.edgeDefaults.labels.style = componentLabelStyle

    const node1 = graph.createNodeAt(new Point(0, 0), undefined, {
      name: 'Design',
      description: 'A styled SVG node',
    })
    const node2 = graph.createNodeAt(new Point(200, 120), undefined, {
      name: 'React',
      description: 'Connected to Design',
    })
    const edge = graph.createEdge(node1, node2)
    graph.addLabel({
      owner: edge,
      text: 'Design to React',
      tag: {
        name: 'Design to React',
        progress: 80,
      },
    })

    void initializedGraphComponent.fitGraphBounds()
  }, [])

  const exportGraphML = useCallback(async () => {
    const graphml = await createGraphMLIOHandler().write(graphComponent.graph)
    const url = URL.createObjectURL(new Blob([graphml], { type: 'application/xml' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'yfiles-react-example.graphml'
    link.click()
    URL.revokeObjectURL(url)
  }, [graphComponent])
  const importGraphML = useCallback(
    async (file: File) => {
      const graphml = await file.text()
      await createGraphMLIOHandler().readFromGraphMLText(graphComponent.graph, graphml)
      await graphComponent.fitGraphBounds()
    },
    [graphComponent],
  )
  const onImportFile = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.currentTarget.files?.[0]
      if (file) {
        await importGraphML(file)
      }
    },
    [importGraphML],
  )

  return (
    <>
      <div className="example-actions">
        <button onClick={() => fileInputRef.current?.click()}>Import GraphML</button>
        <button onClick={exportGraphML}>Download GraphML</button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".graphml,application/xml,text/xml"
          onChange={onImportFile}
          hidden
        />
        <span className="hint">Import a GraphML file or download the live yFiles model.</span>
      </div>
      <GraphView onInit={onInit} className="graph-frame" />
    </>
  )
}
