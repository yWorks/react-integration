import type { ComponentProps, ComponentType, ReactElement } from 'react'
import { useEffect } from 'react'
import {
  type GraphInputMode,
  type IModelItem,
  type QueryItemToolTipEventArgs,
  type ToolTipInputMode,
} from '@yfiles/yfiles'
import { useGraphComponent } from '../GraphComponentProvider/GraphComponentProvider.tsx'
import { usePortal } from '../Portal/Portal.tsx'

/**
 * Props passed to the component rendered inside the tooltip.
 *
 * @remarks
 * The component receives the queried
 * item and the input mode managing the tooltip.
 *
 * @typeParam TCustomProps - Additional props passed to the tooltip component.
 */
export type RenderToolTipProps<TCustomProps extends object = Record<string, unknown>> = {
  /** The graph item for which the tooltip was displayed, or `null` when the query has no associated item. */
  item: IModelItem | null
  /** The {@link @yfiles/yfiles.ToolTipInputMode} that manages this tooltip. */
  toolTipInputMode: ToolTipInputMode
} & TCustomProps

/**
 * Props for the {@link ToolTip} component.
 *
 * @typeParam TContent - The React component rendered inside the tooltip.
 */
export type ToolTipProps<TContent extends ComponentType<RenderToolTipProps>> = {
  /**
   * The React component to render inside the tooltip.
   *
   * @remarks
   * When omitted, no tooltip listener is installed.
   */
  content?: TContent
  /**
   * Additional props passed to the `content` component (e.g., state like dark and light mode).
   *
   * @remarks
   * Their type is inferred from `content`. The `item` and `toolTipInputMode` props are reserved for
   * the queried graph item and the input mode managing the tooltip.
   */
  contentProps?: Omit<ComponentProps<TContent>, 'item' | 'toolTipInputMode'>
}

/**
 * Enables rendering a custom React-based tooltip for graph items.
 *
 * @remarks
 * Use this component to build tooltips with React components, state, or custom UI libraries. The
 * graph component's default input mode handles tooltip queries; no additional input-mode setup is
 * needed. Set `GraphInputMode.toolTipItems` only when you need to change which items are queried.
 * The content receives the queried item (which can be `null`) and managing `ToolTipInputMode`;
 * provide additional props with `contentProps`. Unmounting this component removes its custom
 * content. For standard tooltips, yFiles also supports an HTML element or a string.
 * The tooltip container has no default styling. Style it with `yfiles-react-tooltip-container`.
 *
 * @example
 * ```tsx
 * import { GraphView, ToolTip, type RenderToolTipProps } from '@yfiles/react-integration'
 *
 * function CustomToolTip({ item }: RenderToolTipProps) {
 *   return (
 *     <div className="tooltip-card">
 *       <strong>Item:</strong> {item?.toString()}
 *     </div>
 *   )
 * }
 *
 * function MyGraphView() {
 *   return (
 *     <GraphView>
 *       <ToolTip content={CustomToolTip} />
 *     </GraphView>
 *   )
 * }
 * ```
 * ```css
 * .tooltip-card {
 *   padding: 8px 12px;
 *   border: 1px solid #e4e9f2;
 *   border-radius: 8px;
 *   background: #fff;
 *   box-shadow: 0 6px 18px rgb(31 48 81 / 14%);
 *   color: #172033;
 * }
 * ```
 * @typeParam TContent - The type of the component that renders the tooltip.
 *
 * @see {@link ContextMenu}
 */
export function ToolTip<
  TContent extends ComponentType<RenderToolTipProps<any>> = ComponentType<RenderToolTipProps>,
>(props: ToolTipProps<TContent>): ReactElement {
  const { content, contentProps } = props
  const graphComponent = useGraphComponent()
  const { createTarget, clearTarget, portal } = usePortal(content, contentProps)
  const enabled = !!content

  useEffect(() => {
    if (!graphComponent || !enabled) {
      clearTarget()
      return
    }
    const inputMode = graphComponent.inputMode as GraphInputMode

    // Register a listener for when a tooltip should be shown.
    const queryItemToolTipListener = (evt: QueryItemToolTipEventArgs<IModelItem>): void => {
      if (evt.handled) {
        // ToolTip content has already been assigned -> nothing to do.
        return
      }

      // Default popover css class is intended for plain-text tooltips, replace it for React-component tooltips
      evt.popover.cssClass = 'yfiles-react-tooltip-container'

      // Use a rich HTML element as tooltip content. Alternatively, a plain string would do as well.
      evt.toolTip = createTarget(evt.item, inputMode.toolTipInputMode)

      // Indicate that the tooltip content has been set.
      evt.handled = true
    }
    inputMode.addEventListener('query-item-tool-tip', queryItemToolTipListener)

    return (): void => {
      inputMode.removeEventListener('query-item-tool-tip', queryItemToolTipListener)
    }
  }, [createTarget, clearTarget, enabled, graphComponent])

  return <>{portal}</>
}
