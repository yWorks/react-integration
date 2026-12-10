import { type ReactElement, useState } from 'react'
import { BasicsExample } from './examples/BasicExample/BasicsExample.tsx'
import { DetailsPanelExample } from './examples/DetailsPanel/DetailsPanelExample.tsx'
import { DataDrivenGraphExample } from './examples/DataDrivenGraph/DataDrivenGraphExample.tsx'
import { EditorExample } from './examples/Editor/EditorExample.tsx'
import { MuiOrgChartExample } from './examples/MUIOrgChart/MuiOrgChartExample.tsx'
import { NeighborhoodViewExample } from './examples/NeighborhoodView/NeighborhoodViewExample.tsx'
import { NetworkTelemetryExample } from './examples/NetworkTelemetry/NetworkTelemetryExample.tsx'
import { PopoverExample } from './examples/Popover/PopoverExample.tsx'
import { StyleStateExample } from './examples/StyleState/StyleStateExample.tsx'
import { GraphMLExample } from './examples/GraphML/GraphMLExample.tsx'
import { ExportExample } from './examples/Export/ExportExample.tsx'

const examples = [
  {
    id: 'basics',
    name: 'Graph basics',
    description: 'A GraphComponent with a tooltip, context menu, and graph overview as children.\n',
  },
  {
    id: 'data-driven-graph',
    name: 'Data-driven graph',
    description:
      'A reusable React component that renders a graph from data and updates it when the data changes.',
  },
  {
    id: 'editor',
    name: 'Editor',
    description:
      'Interactively edit a graph and synchronize its structure to JSON data in real time.',
  },
  {
    id: 'popover',
    name: 'Popovers',
    description:
      'Open React popover content with yFiles placement by clicking nodes or using the buttons.',
  },
  {
    id: 'details',
    name: 'Details panel',
    description: 'Select a node to render its details in a separate React component.',
  },
  {
    id: 'neighborhood-view',
    name: 'Neighborhood view',
    description:
      'Synchronize an overview graph and a selected node neighborhood through shared React state.',
  },
  {
    id: 'network-telemetry',
    name: 'Network telemetry',
    description:
      'Keep a network graph alive while its live monitor follows the graph view attachment.',
  },
  {
    id: 'style-state',
    name: 'Style State',
    description:
      'Use React state and a color picker to update node colors and an animated metric card label with a live pie chart.',
  },
  {
    id: 'mui-orgchart',
    name: 'MUI org chart',
    description:
      'Combine MUI cards, person tooltips, light/dark mode, and switchable HTML and SVG node visuals.',
  },
  {
    id: 'export',
    name: 'Print and image export',
    description: 'Print the graph or export its custom SVG card styles as SVG and PNG.',
  },
  {
    id: 'graphml',
    name: 'GraphML export',
    description: 'Import a GraphML file or export the current graph with its custom styles.',
  },
] as const
type ExampleId = (typeof examples)[number]['id']

function App(): ReactElement {
  const [activeExample, setActiveExample] = useState<ExampleId>('basics')
  const selected = examples.find((example) => example.id === activeExample)!
  const renderExample = (): ReactElement => {
    if (activeExample === 'data-driven-graph') return <DataDrivenGraphExample />
    if (activeExample === 'editor') return <EditorExample />
    if (activeExample === 'popover') return <PopoverExample />
    if (activeExample === 'details') return <DetailsPanelExample />
    if (activeExample === 'neighborhood-view') return <NeighborhoodViewExample />
    if (activeExample === 'network-telemetry') return <NetworkTelemetryExample />
    if (activeExample === 'style-state') return <StyleStateExample />
    if (activeExample === 'mui-orgchart') return <MuiOrgChartExample />
    if (activeExample === 'export') return <ExportExample />
    if (activeExample === 'graphml') return <GraphMLExample />
    return <BasicsExample />
  }
  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <span className="eyebrow">YFILES REACT INTEGRATION</span>
          <h1>Interactive examples</h1>
          <p>Small, focused recipes for building yFiles applications with React.</p>
        </div>
        <label className="example-picker">
          Example
          <select
            value={activeExample}
            onChange={(event) => setActiveExample(event.target.value as ExampleId)}
          >
            {examples.map((example) => (
              <option key={example.id} value={example.id}>
                {example.name}
              </option>
            ))}
          </select>
        </label>
      </header>
      <section className="example-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">{selected.name}</span>
            <h2>{selected.description}</h2>
          </div>
          <span className="step-badge">
            {examples.findIndex((example) => example.id === activeExample) + 1} / {examples.length}
          </span>
        </div>
        {renderExample()}
      </section>
    </main>
  )
}

export default App
