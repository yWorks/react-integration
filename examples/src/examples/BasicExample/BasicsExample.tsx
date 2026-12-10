import type { ComponentType, ReactElement } from 'react'
import { useCallback } from 'react'
import {
  ContextMenu,
  GraphOverview,
  GraphView,
  type RenderContextMenuProps,
  type RenderToolTipProps,
  ToolTip,
} from '@yfiles/react-integration'
import { type GraphComponent, GraphEditorInputMode } from '@yfiles/yfiles'
import { populateDemoGraph } from '../graph.ts'
import '../shared.css'
import './BasicsExample.css'

type ItemProps = { accent?: string }

const renderToolTip: ComponentType<RenderToolTipProps<ItemProps>> = ({
  item,
  accent = '#fff',
}: RenderToolTipProps<ItemProps>): ReactElement => (
  <div className="floating-card" style={{ borderColor: accent }}>
    <strong>{item?.tag?.name ?? 'Graph Background'}</strong>
    <span>Hover information</span>
  </div>
)

const renderContextMenu: ComponentType<RenderContextMenuProps<ItemProps>> = ({
  item,
  contextMenuInputMode,
  accent = '#fff',
}: RenderContextMenuProps<ItemProps>): ReactElement => (
  <div className="floating-card context-card" style={{ borderColor: accent }}>
    <strong>{item?.tag?.name ?? 'Graph Background'}</strong>
    <button
      onClick={() => {
        window.alert(`Context menu action clicked for ${item?.tag?.name ?? 'Graph Background'}`)
        contextMenuInputMode.closeMenu()
      }}
    >
      Inspect
    </button>
  </div>
)

export function BasicsExample(): ReactElement {
  return <BasicsExampleContent />
}

function BasicsExampleContent(): ReactElement {
  const onInit = useCallback((graphComponent: GraphComponent) => {
    graphComponent.inputMode = new GraphEditorInputMode()
    populateDemoGraph(graphComponent)
  }, [])
  return (
    <GraphView onInit={onInit} className="graph-frame">
      <ToolTip content={renderToolTip} contentProps={{ accent: '#2878a8' }} />
      <ContextMenu content={renderContextMenu} contentProps={{ accent: '#2878a8' }} />
      <GraphOverview className="overview" />
    </GraphView>
  )
}
