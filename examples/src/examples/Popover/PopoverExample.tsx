import { type ReactElement, useCallback, useEffect, useRef, useState } from 'react'
import { GraphComponentProvider, GraphView, useGraphComponent } from '@yfiles/react-integration'
import { populateDemoGraph } from '../graph.ts'
import {
  type GraphComponent,
  type GraphInputMode,
  type IModelItem,
  INode,
  type ItemClickedEventArgs,
} from '@yfiles/yfiles'
import { Popover } from './Popover.tsx'
import '../shared.css'

export function PopoverExample(): ReactElement {
  return (
    <GraphComponentProvider>
      <PopoverExampleContent />
    </GraphComponentProvider>
  )
}

function PopoverExampleContent(): ReactElement {
  const graphComponent = useGraphComponent()
  const [popovers, setPopovers] = useState<{ id: number; node: INode }[]>([])
  const nextPopoverId = useRef(0)
  const popoverState = 'This message was passed from the parent through popover state'

  const onInit = useCallback((graphComponent: GraphComponent) => {
    populateDemoGraph(graphComponent)
  }, [])

  const openPopover = useCallback((node: INode): void => {
    const id = ++nextPopoverId.current
    setPopovers((current) => {
      if (current.some((popover) => popover.node === node)) {
        return current
      }
      return [...current, { id, node }]
    })
  }, [])

  const closePopover = useCallback((id: number): void => {
    setPopovers((current) => current.filter((popover) => popover.id !== id))
  }, [])

  const closeAll = useCallback((): void => {
    setPopovers([])
  }, [])

  useEffect(() => {
    const inputMode = graphComponent.inputMode as GraphInputMode | null
    if (!inputMode) return

    const onItemClicked = (event: ItemClickedEventArgs<IModelItem>): void => {
      if (event.item instanceof INode) {
        event.handled = true
        openPopover(event.item)
      }
    }

    inputMode.addEventListener('item-clicked', onItemClicked)
    return (): void => {
      inputMode.removeEventListener('item-clicked', onItemClicked)
    }
  }, [graphComponent, openPopover])

  const openNodeAt = (index: number): void => {
    const node = graphComponent.graph.nodes.at(index)
    if (node) openPopover(node)
  }

  return (
    <>
      <div className="example-actions">
        <button onClick={() => openNodeAt(0)}>Open Design</button>
        <button onClick={() => openNodeAt(1)}>Open React</button>
        <button className="secondary" onClick={closeAll}>
          Close all
        </button>
      </div>
      <GraphView onInit={onInit} className="graph-frame">
        {popovers.map(({ id, node }) => (
          <Popover key={id} id={id} node={node} onClose={closePopover} state={popoverState} />
        ))}
      </GraphView>
    </>
  )
}
