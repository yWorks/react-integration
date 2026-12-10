import type { ComponentProps, ComponentType, ReactElement, ReactNode } from 'react'
import { createElement, useCallback, useEffect, useState } from 'react'
import { createPortal, flushSync } from 'react-dom';
import {
  ContextMenuInputMode,
  ToolTipInputMode,
  type IInputMode,
  type IModelItem,
} from '@yfiles/yfiles'

/**
 * Props passed to the component rendered for a graph item.
 */
export type RenderItemProps<TContext extends object = Record<string, unknown>> = {
  /** The model item to render, or `null` when the query has no associated item. */
  item: IModelItem | null
} & Omit<TContext, 'item'>

/** Props for rendering React children into an external DOM container. */
export type PortalProps = {
  /** The DOM element that should contain the rendered component. */
  container: Element | DocumentFragment
  /** The React content to render in the container. */
  children: ReactNode
}

type PortalTarget = {
  container: HTMLDivElement
  item: IModelItem | null
  inputMode: IInputMode | null
}

/**
 * Result returned by the {@link usePortal} hook.
 */
export type UsePortalResult = {
  /** Creates a DOM container element synchronously for an item and schedules its portal content. */
  createTarget: (item: IModelItem | null, inputMode: IInputMode | null) => HTMLDivElement
  /** Releases the active target when its graph attachment ends. */
  clearTarget: () => void
  /** The portal element to include in the React component tree. */
  portal: ReactElement | null
}

/**
 * Renders React content into an external DOM container element.
 *
 * Use this component when you already have a target DOM element (such as an HTML element
 * positioned over the graph or a custom container managed outside React) and want to render
 * a React component into it while preserving React context, hooks, and reactivity.
 */
export function Portal({ container, children }: PortalProps): ReactElement {
  return createPortal(children, container)
}

/**
 * Manages a single active popup or overlay rendered as a React portal.
 *
 * When an imperative event occurs (for example, clicking a node), you can call `createTarget(item)`
 * to synchronously get a new DOM `HTMLDivElement` that you can position and attach to your DOM
 * overlay layer. React will then render your component into that container.
 *
 * `usePortal` manages a **single** active target. Calling `createTarget(newItem)` replaces the
 * previous target with the new one.
 */
export function usePortal<
  TContent extends ComponentType<any> = ComponentType<RenderItemProps>,
  TContext extends object = Record<string, unknown>,
>(renderComponent?: TContent, context?: TContext): UsePortalResult {
  const [target, setTarget] = useState<PortalTarget | null>(null)

  const createTarget = useCallback(
    (item: IModelItem | null, inputMode: IInputMode | null): HTMLDivElement => {
      const container = document.createElement('div')

      // YJS-13836
      // Fixes tooltips not showing in Safari.
      flushSync(() => {
        setTarget({ container, item, inputMode })
      })

      return container
    },
    [],
  )

  const clearTarget = useCallback((): void => setTarget(null), [])

  useEffect(() => {
    return (): void => target?.container.remove()
  }, [target])

  const portal =
    target && renderComponent ? (
      <Portal container={target.container}>
        {createElement(renderComponent, {
          ...context,
          item: target.item,
          ...(target.inputMode instanceof ContextMenuInputMode
            ? { contextMenuInputMode: target.inputMode }
            : target.inputMode instanceof ToolTipInputMode
              ? { toolTipInputMode: target.inputMode }
              : { inputMode: target.inputMode }),
        } as ComponentProps<TContent>)}
      </Portal>
    ) : null

  return { createTarget, clearTarget, portal }
}
