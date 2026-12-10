import { type ReactElement, useCallback } from 'react'
import { type GraphComponent, GraphEditorInputMode, Point, Size, SvgExport } from '@yfiles/yfiles'
import {
  GraphComponentProvider,
  GraphView,
  type NodeComponentProps,
  SvgComponentNodeStyle,
  useGraphComponent,
} from '@yfiles/react-integration'

type CardData = { name: string; role: string; team: string }

/**
 * Demonstrates printing and exporting a graph with custom SVG card node styles.
 */
export function ExportExample(): ReactElement {
  return (
    <GraphComponentProvider>
      <ExportExampleContent />
    </GraphComponentProvider>
  )
}

/** Renders the graph and provides print, SVG export, and PNG export actions. */
function ExportExampleContent(): ReactElement {
  const graphComponent = useGraphComponent()

  const onInit = useCallback((component: GraphComponent): void => {
    const graph = component.graph
    graph.nodeDefaults.style = new SvgComponentNodeStyle<CardData>({ component: CardNode })
    graph.nodeDefaults.size = new Size(190, 92)

    graph.createNodeAt({
      location: new Point(0, 0),
      tag: {
        name: 'Avery Chen',
        role: 'Product Designer',
        team: 'Experience',
      },
    })
    graph.createNodeAt({
      location: new Point(250, 140),
      tag: {
        name: 'Jordan Lee',
        role: 'Software Engineer',
        team: 'Platform',
      },
    })
    graph.createNodeAt({
      location: new Point(250, -140),
      tag: {
        name: 'Morgan Patel',
        role: 'Data Scientist',
        team: 'Insights',
      },
    })

    graph.createEdge(graph.nodes.get(0)!, graph.nodes.get(1)!)
    graph.createEdge(graph.nodes.get(0)!, graph.nodes.get(2)!)

    component.inputMode = new GraphEditorInputMode()
    void component.fitGraphBounds()
  }, [])

  /** Exports the current graph as an SVG file. */
  const exportSvg = useCallback(async (): Promise<void> => {
    const exporter = new SvgExport(graphComponent.viewport)
    const svg = await exporter.exportSvgAsync(graphComponent)
    const svgText = SvgExport.exportSvgString(svg)
    download(new Blob([svgText], { type: 'image/svg+xml' }), 'team-cards.svg')
  }, [graphComponent])

  /** Exports the current graph as a PNG file by rasterizing its SVG export. */
  const exportPng = useCallback(async (): Promise<void> => {
    const exporter = new SvgExport(graphComponent.viewport)
    const svg = await exporter.exportSvgAsync(graphComponent)
    const svgText = SvgExport.exportSvgString(svg)
    const image = new Image()
    const url = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }))
    image.onload = (): void => {
      const canvas = document.createElement('canvas')
      canvas.width = svg.viewBox.baseVal.width
      canvas.height = svg.viewBox.baseVal.height
      canvas.getContext('2d')?.drawImage(image, 0, 0)
      URL.revokeObjectURL(url)
      canvas.toBlob((blob) => blob && download(blob, 'team-cards.png'), 'image/png')
    }
    image.src = url
  }, [graphComponent])

  /** Opens a print window containing the current graph as an inline SVG. */
  const print = useCallback(async (): Promise<void> => {
    const exporter = new SvgExport({
      inlineSvgImages: true,
      worldBounds: graphComponent.contentBounds,
      encodeImagesBase64: true,
      zoom: 1,
      scale: 1,
    })
    const svg = await exporter.exportSvgAsync(graphComponent)
    const content = SvgExport.exportSvgString(svg)
    const printWindow = window.open('', '_blank')
    if (!printWindow) return
    printWindow.document.body.style.margin = '0'
    printWindow.document.body.innerHTML = content
    printWindow.requestAnimationFrame(() => printWindow.print())
  }, [graphComponent])

  return (
    <>
      <div className="example-actions">
        <button onClick={print}>Print</button>
        <button onClick={() => void exportSvg()}>Export SVG</button>
        <button onClick={() => void exportPng()}>Export PNG</button>
        <span className="hint">The custom SVG cards are preserved in each export.</span>
      </div>
      <GraphView onInit={onInit} className="graph-frame" />
    </>
  )
}

/** Renders a team member's name, role, and team as a custom SVG card node. */
function CardNode({ node, tag }: NodeComponentProps<CardData>): ReactElement {
  const { width, height } = node.layout
  const data = tag ?? { name: 'Team member', role: 'Contributor', team: 'Team' }
  return (
    <g style={{ userSelect: 'none' }}>
      <rect width={width} height={height} rx={12} fill="#fff" stroke="#cbd8e5" />
      <rect width={width} height={10} rx={12} fill="#2878a8" />
      <rect y={6} width={width} height={4} fill="#2878a8" />
      <circle cx={30} cy={40} r={18} fill="#d9edf7" />
      <text
        x={30}
        y={40}
        textAnchor="middle"
        dominantBaseline="central"
        fill="#16324f"
        fontSize={14}
        fontWeight={700}
        fontFamily="sans-serif"
      >
        {data.name.charAt(0)}
      </text>
      <text x={58} y={36} fill="#16324f" fontSize={13} fontWeight={700} fontFamily="sans-serif">
        {data.name}
      </text>
      <text x={58} y={56} fill="#557087" fontSize={10} fontFamily="sans-serif">
        {data.role}
      </text>
      <text x={16} y={82} fill="#2878a8" fontSize={10} fontWeight={600} fontFamily="sans-serif">
        {data.team} team
      </text>
    </g>
  )
}

/** Starts a browser download for the supplied blob. */
function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
