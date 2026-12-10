import type { ReactElement, ReactNode } from 'react'
import React, { useLayoutEffect, useRef } from 'react'
import type { GraphComponent } from '@yfiles/yfiles'
import {
  GraphComponentProvider,
  useGraphComponent,
  useGraphComponentInternal,
} from '../GraphComponentProvider/GraphComponentProvider.tsx'
import {
  attachGraphComponent,
  detachGraphComponent,
} from '../GraphComponentProvider/GraphComponentLifecycle.ts'

import './GraphView.css'
import { Portal } from '../Portal/Portal.tsx'

/**
 * Props for {@link GraphView}, including its initialization callback, container styling, and
 * optional overlay content.
 */
export type GraphViewProps = {
  /**
   * Called once when the yFiles {@link @yfiles/yfiles.GraphComponent} is first attached to a view.
   *
   * @remarks
   * Use this callback to configure input modes, default styles, or initial graph items. If the graph
   * is owned by a {@link GraphComponentProvider}, detaching and reattaching a `GraphView` does not
   * call `onInit` again. Use {@link useGraphComponentReady} for work that must be set up and cleaned
   * up on each view attachment.
   *
   * @param graphComponent The graph component owned by this view or its nearest provider.
   * @note
   * Do not rely on the teardown order between this graph owner and components that use the {@link @yfiles/yfiles.GraphComponent}.
   * A component's cleanup may run after the {@link @yfiles/yfiles.GraphComponent} has been disposed; check that any {@link @yfiles/yfiles.GraphComponent} members
   * accessed during cleanup are still available.
   */
  onInit?: (graphComponent: GraphComponent) => void
  /**
   * Inline CSS styles applied to the container element.
   *
   * @remarks
   * Use this to set an explicit size or override the default fill sizing.
   */
  style?: React.CSSProperties
  /**
   * Optional CSS class name applied to the container element.
   *
   * @remarks
   * Its styles can override the default fill sizing.
   */
  className?: string
  /**
   * Optional children rendered in the graph component's overlay panel, such as an overview or
   * custom overlay content.
   */
  children?: ReactNode | ReactNode[]
}
/**
 * The central React component for displaying and interacting with a <em>yFiles for HTML</em> graph visualization.
 *
 * @remarks
 * It embeds the yFiles graph component into the React DOM and provides access to the underlying
 * {@link @yfiles/yfiles.GraphComponent} instance through React context.
 *
 * Import `@yfiles/react-integration/style.css` to make the host fill its parent with no minimum
 * dimensions. Its parent needs a definite height for the host to fill available height; flex and
 * grid layouts may also need explicit sizing rules on their children. Use `className` or `style` to
 * override the default sizing. Children are rendered in the graph component's overlay panel.
 *
 * Without an ancestor {@link GraphComponentProvider}, the view creates and owns its graph
 * component. With a provider, it attaches the provider's graph; the provider keeps that graph alive
 * when a view unmounts and can share it with sibling components.
 *
 * @example
 * ```tsx
 * import { GraphView } from '@yfiles/react-integration'
 * import type { GraphComponent } from '@yfiles/yfiles'
 * import { useCallback } from 'react'
 *
 * function MyGraphView() {
 *   return <GraphContent />
 * }
 *
 * function GraphContent() {
 *   const initialize = useCallback((graphComponent: GraphComponent) => {
 *     graphComponent.graph.createNode()
 *   }, [])
 *   return <GraphView onInit={initialize} className="graph-container" />
 * }
 * ```
 * @see {@link GraphComponentProvider}
 * @see {@link useGraphComponent}
 */
export function GraphView(props: GraphViewProps): ReactElement {
  const isWrapped = useGraphComponentInternal()

  if (isWrapped) {
    return <GraphComponentCore {...props} />
  }
  return (
    <GraphComponentProvider>
      <GraphComponentCore {...props} />
    </GraphComponentProvider>
  )
}

function GraphComponentCore({ onInit, className, style, children }: GraphViewProps): ReactElement {
  const hostRef = useRef<HTMLDivElement>(null)
  const graphComponent = useGraphComponent()
  const onInitRef = useRef(onInit)

  useLayoutEffect(() => {
    onInitRef.current = onInit
  }, [onInit])

  useLayoutEffect(() => {
    const hostElement = hostRef.current
    if (!hostElement) return
    attachGraphComponent(graphComponent, hostElement, onInitRef.current)
    return (): void => {
      detachGraphComponent(graphComponent, hostElement)
    }
  }, [graphComponent])

  return (
    <div
      style={style}
      className={['yfiles-graph-component-wrapper', className].filter(Boolean).join(' ')}
      ref={hostRef}
    >
      <Portal container={graphComponent.overlayPanel}>{children}</Portal>
    </div>
  )
}
