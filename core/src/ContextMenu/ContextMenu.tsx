import type {
  ContextMenuInputMode,
  GraphInputMode,
  IModelItem,
  PopulateItemContextMenuEventArgs,
} from '@yfiles/yfiles'
import type { ComponentProps, ComponentType, ReactElement } from 'react'
import { useEffect } from 'react'
import { useGraphComponent } from '../GraphComponentProvider/GraphComponentProvider.tsx'
import { usePortal } from '../Portal/Portal.tsx'

/**
 * Props passed to the component rendered inside the context menu.
 *
 * @typeParam TCustomProps - A record of types for custom props
 */
export type RenderContextMenuProps<TCustomProps extends object = Record<string, unknown>> = {
  /** The graph item for which the context menu was opened, or `null` if the event has no item. */
  item: IModelItem | null
  /** The {@link @yfiles/yfiles.ContextMenuInputMode} that manages the context menu.
   *
   * @remarks
   * For example, use it to close the menu after an action. */
  contextMenuInputMode: ContextMenuInputMode
} & TCustomProps

/**
 * Props for the {@link ContextMenu} component.
 *
 * @typeParam TContent - The type of the component rendering the context menu
 */
export type ContextMenuProps<TContent extends ComponentType<RenderContextMenuProps>> = {
  /**
   * The React component to render inside the context menu.
   */
  content?: TContent
  /**
   * Additional props passed to the `content` component (e.g., state like dark and light mode).
   *
   * @remarks
   * Their type is inferred from `content`. The `item` and `contextMenuInputMode` props are reserved
   * for the item under the pointer and the input mode managing the menu.
   */
  contentProps?: Omit<ComponentProps<TContent>, 'item' | 'contextMenuInputMode'>
}

/**
 * Enables rendering a custom React-based context menu for graph items selected by
 * {@link @yfiles/yfiles.GraphInputMode.contextMenuItems}.
 *
 * @remarks
 * Use this component to build context menus with React components, state, or custom UI libraries.
 * The graph component's default input mode handles context-menu queries; no additional input-mode setup
 * is needed. By default, queries are raised for nodes and edges, while a query on the empty canvas
 * can provide `item: null`. Set `GraphInputMode.contextMenuItems` only when you need to change which
 * items trigger queries. The content receives the queried item and managing `ContextMenuInputMode`;
 * provide additional content props with `contentProps`. For standard menus, yFiles also supports an
 * HTML element or an array of menu entry descriptors. Closing the menu clears its content, and
 * unmounting this component also closes an open menu.
 *
 * @example
 * ```tsx
 * import { ContextMenu, GraphView, type RenderContextMenuProps } from '@yfiles/react-integration'
 *
 * function MyContextMenu({ item, contextMenuInputMode }: RenderContextMenuProps) {
 *   return (
 *     <div className="context-menu">
 *       <button onClick={() => contextMenuInputMode.closeMenu()}>
 *         Menu for {item?.toString() ?? 'the empty canvas'}
 *       </button>
 *     </div>
 *   )
 * }
 *
 * function App() {
 *   return (
 *     <GraphView>
 *       <ContextMenu content={MyContextMenu} />
 *     </GraphView>
 *   )
 * }
 * ```
 *
 * @typeParam TContent - The type of the component that renders the context menu.
 *
 * @see {@link ToolTip}
 */
export function ContextMenu<
  TContent extends ComponentType<RenderContextMenuProps<any>> =
    ComponentType<RenderContextMenuProps>,
>(props: ContextMenuProps<TContent>): ReactElement {
  const { content, contentProps } = props
  const graphComponent = useGraphComponent()
  const { createTarget, clearTarget, portal } = usePortal(content, contentProps)
  const enabled = !!content
  useEffect(() => {
    if (!enabled) {
      clearTarget()
      return
    }

    const inputMode = graphComponent.inputMode as GraphInputMode
    let menuIsOpen = false

    const listener = (evt: PopulateItemContextMenuEventArgs<IModelItem>): void => {
      if (evt.handled) return
      evt.contextMenu = createTarget(evt.item, inputMode.contextMenuInputMode)
      menuIsOpen = true
    }
    const menuClosedListener = (): void => {
      menuIsOpen = false
      clearTarget()
    }

    inputMode.addEventListener('populate-item-context-menu', listener)
    inputMode.contextMenuInputMode.addEventListener('menu-closed', menuClosedListener)
    return (): void => {
      inputMode.removeEventListener('populate-item-context-menu', listener)
      inputMode.contextMenuInputMode.removeEventListener('menu-closed', menuClosedListener)
      if (menuIsOpen) {
        inputMode.contextMenuInputMode.closeMenu()
      }
      menuIsOpen = false
      clearTarget()
    }
  }, [createTarget, clearTarget, enabled, graphComponent])
  return <>{portal}</>
}
