import { type ReactElement, useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Chip, FormControlLabel, Stack, Switch, Typography } from '@mui/material'
import { ThemeProvider } from '@mui/material/styles'
import {
 GraphViewerInputMode, type GraphComponent,
  GraphEditorInputMode,
  GraphItemTypes,
  type INode,
  PolylineEdgeStyle,
  TreeLayout
,
} from '@yfiles/yfiles'
import {
  GraphComponentProvider,
  GraphView,
  HtmlComponentNodeStyle,
  type RenderToolTipProps,
  SvgComponentNodeStyle,
  ToolTip,
  useGraphComponent,
  usePropsProvider,
} from '@yfiles/react-integration'
import {
  getOrgChartTheme,
  type OrgChartColorMode,
  type OrgChartPerson,
  OrgChartStyleState,
  renderMuiOrgChartNode,
  renderSvgOrgChartNode,
} from './MuiOrgChartNode.tsx'
import './MuiOrgChartExample.css'
import { nodeBounds, people, relationships } from './orgChartData.ts'

type MuiOrgChartToolTipProps = RenderToolTipProps<{ colorMode: OrgChartColorMode }>

function MuiOrgChartToolTip({ item, colorMode }: MuiOrgChartToolTipProps): ReactElement | null {
  const person = item?.tag as OrgChartPerson | undefined
  if (!person) {
    return null
  }

  return (
    <div
      className={`mui-orgchart-tooltip${colorMode === 'dark' ? ' mui-orgchart-tooltip-dark' : ''}`}
    >
      <div className="mui-orgchart-tooltip-heading">
        <span className="mui-orgchart-tooltip-dot" style={{ backgroundColor: person.color }} />
        <strong>{person.name}</strong>
      </div>
      <span>{person.role}</span>
      <small>
        {person.team} · {person.location} · {person.status}
      </small>
    </div>
  )
}

export function MuiOrgChartExample(): ReactElement {
  return (
    <GraphComponentProvider>
      <MuiOrgChartExampleContent />
    </GraphComponentProvider>
  )
}

function MuiOrgChartExampleContent(): ReactElement {
  const graphComponent = useGraphComponent()
  const [colorMode, setColorMode] = useState<OrgChartColorMode>('light')
  const [renderMode, setRenderMode] = useState<'html' | 'svg'>('html')
  const [selectedNodes, setSelectedNodes] = useState<INode[]>([])
  const [spotlightNode, setSpotlightNode] = useState<INode | null>(null)
  const theme = useMemo(() => getOrgChartTheme(colorMode), [colorMode])

  const onSpotlight = useCallback((node: INode): void => {
    setSpotlightNode((current) => (current === node ? null : node))
  }, [])

  const styleState = useMemo<OrgChartStyleState>(
    () => ({ colorMode, selectedNodes, spotlightNode, onSpotlight }),
    [colorMode, onSpotlight, selectedNodes, spotlightNode],
  )
  const propsProvider = usePropsProvider(styleState)

  const htmlNodeStyle = useMemo(
    () =>
      new HtmlComponentNodeStyle({
        component: renderMuiOrgChartNode,
        propsProvider,
      }),
    [propsProvider],
  )
  const svgNodeStyle = useMemo(
    () =>
      new SvgComponentNodeStyle({
        component: renderSvgOrgChartNode,
        propsProvider,
      }),
    [propsProvider],
  )
  const nodeStyle = renderMode === 'html' ? htmlNodeStyle : svgNodeStyle

  const onInit = useCallback(
    (initializedGraphComponent: GraphComponent) => {
      initializedGraphComponent.inputMode = new GraphEditorInputMode({
        selectableItems: GraphItemTypes.NODE,
      })
      initializedGraphComponent.graph.edgeDefaults.style = new PolylineEdgeStyle({
        cssClass: 'mui-orgchart-edge',
        stroke: '#a9bfcc',
        smoothingLength: 12,
      })
      const nodes = new Map<string, INode>()
      for (const person of people) {
        nodes.set(
          person.id,
          initializedGraphComponent.graph.createNode({
            layout: nodeBounds[person.id],
            style: nodeStyle,
            tag: person,
          }),
        )
      }
      for (const [sourceId, targetId] of relationships) {
        initializedGraphComponent.graph.createEdge(nodes.get(sourceId)!, nodes.get(targetId)!)
      }
      initializedGraphComponent.graph.applyLayout(
        new TreeLayout({ layoutOrientation: 'top-to-bottom' }),
      )
      void initializedGraphComponent.fitGraphBounds()
    },
    [nodeStyle],
  )

  const toggleRenderMode = (): void => {
    const nextMode = renderMode === 'html' ? 'svg' : 'html'
    setRenderMode(nextMode)
    const nextStyle = nextMode === 'html' ? htmlNodeStyle : svgNodeStyle
    graphComponent.graph.nodes.forEach((node) => graphComponent.graph.setStyle(node, nextStyle))
  }

  useEffect(() => {
    const updateSelection = (): void => setSelectedNodes(graphComponent.selection.nodes.toArray())
    const abortController = new AbortController()
    ;(graphComponent.inputMode as GraphViewerInputMode).addEventListener(
      'multi-selection-finished',
      updateSelection,
      { signal: abortController.signal },
    )
    updateSelection()
    return (): void => abortController.abort()
  }, [graphComponent])

  const selectedPersons = selectedNodes
    .map((item) => item.tag as OrgChartPerson | undefined)
    .filter((person): person is OrgChartPerson => person !== undefined)
  const toolbarTextColor = colorMode === 'dark' ? '#b8d6e5' : '#557087'
  return (
    <ThemeProvider theme={theme}>
      <div className="mui-orgchart" data-color-mode={colorMode}>
        <Stack
          className="mui-orgchart-toolbar"
          direction="row"
          spacing={1.5}
          sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: 'center', flex: '1 1 320px', minWidth: 0 }}
          >
            <Chip label="MUI + yFiles" color="primary" size="small" />
            <Typography
              variant="body2"
              sx={{
                color: toolbarTextColor,
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {selectedPersons.length > 0
                ? `Selected: ${selectedPersons.map((person) => person.name).join(', ')}`
                : 'Select a person to explore the chart'}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Button size="small" variant="outlined" onClick={toggleRenderMode}>
              {renderMode === 'html' ? 'Use SVG cards' : 'Use HTML cards'}
            </Button>
            <FormControlLabel
              sx={{
                color: toolbarTextColor,
                '& .MuiFormControlLabel-label': { color: toolbarTextColor },
              }}
              control={
                <Switch
                  checked={colorMode === 'dark'}
                  onChange={(_, checked) => setColorMode(checked ? 'dark' : 'light')}
                  size="small"
                />
              }
              label={colorMode === 'dark' ? 'Dark mode' : 'Light mode'}
            />
            <Button
              size="small"
              variant="outlined"
              onClick={() => void graphComponent.fitGraphBounds()}
            >
              Fit chart
            </Button>
            <Button
              size="small"
              variant="text"
              onClick={() => setSpotlightNode(null)}
              disabled={!spotlightNode}
              sx={{
                '&.Mui-disabled': { color: colorMode === 'dark' ? '#8298a7' : '#5c7180' },
              }}
            >
              Clear spotlight
            </Button>
          </Stack>
        </Stack>
        <GraphView onInit={onInit} className="graph-frame">
          <ToolTip content={MuiOrgChartToolTip} contentProps={{ colorMode }} />
        </GraphView>
      </div>
    </ThemeProvider>
  )
}
