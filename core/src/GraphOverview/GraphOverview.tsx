import React, { type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import { useGraphComponent } from '../GraphComponentProvider/GraphComponentProvider.tsx'
import { GraphOverviewComponent } from '@yfiles/yfiles'
import { Portal } from '../Portal/Portal.tsx'

/**
 * Props for {@link GraphOverview}, including its initialization callback, container styling, and
 * optional content rendered in the overview's overlay panel.
 */
export type GraphOverviewProps = {
  /**
   * Called once after the yFiles {@link @yfiles/yfiles.GraphOverviewComponent} is created.
   *
   * @remarks
   * Use this to configure behavior and styling of the overview.
   *
   * @param graphOverviewComponent The overview bound to the nearest graph component.
   */
  onInit?: (graphOverviewComponent: GraphOverviewComponent) => void
  /**
   * Inline CSS styles applied to the container element.
   */
  style?: React.CSSProperties
  /**
   * Optional CSS class name applied to the container element.
   */
  className?: string
  /**
   * Optional React content rendered in the overview component's overlay panel.
   */
  children?: ReactNode
}

/**
 * Renders a yFiles {@link @yfiles/yfiles.GraphOverviewComponent} for the graph component provided
 * by the nearest graph context.
 *
 * @remarks
 * Place this component inside a `GraphView` or under a `GraphComponentProvider`.
 * The overview is positioned at the top-left of the graph overlay panel and defaults to 100 by 100
 * pixels. Use `style` or `className` to size and position its host. The overview is cleaned up when
 * this component unmounts; its children are rendered in the overview's own overlay panel.
 * Use {@link GraphOverviewProps.onInit} to access and configure the underlying
 * {@link @yfiles/yfiles.GraphOverviewComponent}.
 *
 * @example
 * ```tsx
 * import { GraphOverview, GraphView } from '@yfiles/react-integration'
 *
 * function MyGraphView() {
 *   return (
 *     <GraphView>
 *       <GraphOverview
 *         onInit={(overview) => {
 *           // Configure overview settings
 *         }}
 *         className="overview-panel"
 *       />
 *     </GraphView>
 *   )
 * }
 * ```
 * @see {@link GraphView}
 */
export function GraphOverview(props: GraphOverviewProps): ReactElement | null {
  const { onInit, style, className, children } = props
  const graphComponent = useGraphComponent()
  const overviewContainer = useRef<HTMLDivElement>(null)
  const onInitRef = useRef(onInit)
  const [graphOverviewComponent, setGraphOverviewComponent] =
    useState<GraphOverviewComponent | null>(null)

  useEffect(() => {
    onInitRef.current = onInit
  }, [onInit])

  useEffect(() => {
    if (overviewContainer.current) {
      const overview = new GraphOverviewComponent(overviewContainer.current, graphComponent)
      setGraphOverviewComponent(overview)
      onInitRef.current?.(overview)
      return (): void => {
        overview.cleanUp()
      }
    }
  }, [graphComponent])

  return (
    <>
      <div
        style={{ position: 'absolute', pointerEvents: 'auto', ...style }}
        ref={overviewContainer}
        className={['yfiles-graph-overview-component-wrapper', className].filter(Boolean).join(' ')}
      >
        {graphOverviewComponent && (
          <Portal container={graphOverviewComponent.overlayPanel}>{children}</Portal>
        )}
      </div>
    </>
  )
}
