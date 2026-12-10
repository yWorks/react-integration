import { type ReactElement, useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useGraphComponentReady } from '@yfiles/react-integration'
import { createPortal } from 'react-dom'
import {
  type GraphComponent,
  type GraphInputMode,
  type INode,
  Point,
  PopoverBehavior,
  PopoverDescriptor,
} from '@yfiles/yfiles'

export type PopoverProps = {
  id: number
  node: INode
  onClose: (id: number) => void
  state: string
}

function PopoverCard({
  node,
  state,
  close,
}: {
  node: INode
  state: string
  close: () => void
}): ReactElement {
  return (
    <div className="popover-card" style={{ borderColor: node.tag?.color ?? '#2878a8' }}>
      <strong>{node.tag?.name ?? 'Node'}</strong>
      <span>{node.tag?.description ?? 'A yFiles graph node'}</span>
      <small>Popover State: {state}</small>
      <small>
        Position: {node.layout.x.toFixed(0)}, {node.layout.y.toFixed(0)}
      </small>
      <button onClick={close}>Close</button>
    </div>
  )
}

export function Popover({ id, node, onClose, state }: PopoverProps): ReactElement {
  const descriptorRef = useRef<PopoverDescriptor | null>(null)
  const closeRef = useRef({ id, onClose })
  const [element] = useState(() => document.createElement('div'))
  useLayoutEffect(() => {
    closeRef.current = { id, onClose }
  }, [id, onClose])

  useGraphComponentReady(
    useCallback(
      (graphComponent: GraphComponent): void | (() => void) => {
        const inputMode = graphComponent.inputMode as GraphInputMode | null
        const popoverManager = inputMode?.popoverManager
        if (!popoverManager) {
          closeRef.current.onClose(closeRef.current.id)
          element.remove()
          return
        }

        let isUnmounting = false

        const descriptor = new PopoverDescriptor({
          anchor: new Point(node.layout.x + node.layout.width * 0.5, node.layout.y),
          ratios: new Point(0.5, 1),
          offset: new Point(0, -10),
          behavior: PopoverBehavior.MANUAL,
          content: element,
        })
        descriptorRef.current = descriptor
        const onDescriptorClosed = (): void => {
          if (!isUnmounting) {
            closeRef.current.onClose(closeRef.current.id)
          }
        }

        descriptor.addEventListener('closed', onDescriptorClosed)

        void popoverManager
          .open(descriptor)
          .then((opened) => {
            if (!opened) {
              onDescriptorClosed()
            } else if (isUnmounting && descriptor.isOpen) {
              descriptor.close()
            }
          })
          .catch((error: unknown) => {
            onDescriptorClosed()
            throw error
          })

        return (): void => {
          isUnmounting = true
          descriptor.removeEventListener('closed', onDescriptorClosed)
          if (descriptorRef.current === descriptor) descriptorRef.current = null
          if (descriptor.isOpen) {
            descriptor.close()
          }
          element.remove()
        }
      },
      [element, node],
    ),
  )

  return createPortal(
    <PopoverCard node={node} state={state} close={() => descriptorRef.current?.close()} />,
    element,
  )
}
