import { useCallback, useEffect, useRef } from 'react'
import { useGraphComponent } from '../GraphComponentProvider/GraphComponentProvider.tsx'

/**
 * Provides additional props for a React component style, such as application state or values that
 * are not part of a graph item's tag.
 *
 * @remarks
 * Return the application values that the style-rendered component needs in addition to the graph item's tag.
 *
 * @typeParam TProps - The type of the props object returned by this provider.
 * @returns The props object that the style-rendered component needs.
 *
 * @see {@link usePropsProvider}
 * @see {@link SvgComponentNodeStyle}
 * @see {@link SvgComponentLabelStyle}
 * @see {@link HtmlComponentNodeStyle}
 * @see {@link HtmlComponentLabelStyle}
 */
export type PropsProvider<TProps extends object> = () => TProps

/**
 * Hook that creates a {@link PropsProvider} for props used by component styles.
 *
 * @remarks
 * Pass changing application props to the hook and use its result as a style's `propsProvider`. The
 * style-rendered component then reflects those values when they change, even if the graph item's tag
 * remains unchanged.
 *
 * @example
 * ```tsx
 * import { useState } from 'react'
 * import type { GraphComponent } from '@yfiles/yfiles'
 * import {
 *   HtmlComponentNodeStyle,
 *   type NodeComponentProps,
 *   GraphView,
 *   GraphComponentProvider,
 *   usePropsProvider,
 * } from '@yfiles/react-integration'
 *
 * type NodeProps = { highlighted: boolean }
 *
 * type NodeTag = { name: string }
 *
 * function NodeComponent({ tag, highlighted }: NodeComponentProps<NodeTag, NodeProps>) {
 *   return <div className={highlighted ? 'node highlighted' : 'node'}>{tag.name}</div>
 * }
 *
 * function GraphExample() {
 *   return (
 *     <GraphComponentProvider>
 *       <GraphExampleContent />
 *     </GraphComponentProvider>
 *   )
 * }
 *
 * function GraphExampleContent() {
 *   const [highlighted, setHighlighted] = useState(false)
 *   const propsProvider = usePropsProvider({ highlighted })
 *
 *   const onInit = (graphComponent: GraphComponent): void => {
 *     graphComponent.graph.nodeDefaults.style = new HtmlComponentNodeStyle<NodeTag, NodeProps>({
 *       component: NodeComponent,
 *       propsProvider,
 *     })
 *   }
 *
 *   return (
 *     <>
 *       <button onClick={() => setHighlighted((h) => !h)}>Toggle Highlight</button>
 *       <GraphView onInit={onInit} />
 *     </>
 *   )
 * }
 * ```
 *
 * @typeParam TProps - Type of the return object to be passed to component styles.
 * @param props - The props to be passed to component styles.
 * @returns - The provider returning the props object that the style-rendered component needs.
 *
 * @see {@link PropsProvider}
 * @see {@link SvgComponentNodeStyle}
 * @see {@link SvgComponentLabelStyle}
 * @see {@link HtmlComponentNodeStyle}
 * @see {@link HtmlComponentLabelStyle}
 */
export function usePropsProvider<TProps extends object>(props: TProps): PropsProvider<TProps> {
  const graphComponent = useGraphComponent()
  const propsRef = useRef(props)

  useEffect(() => {
    propsRef.current = props
    graphComponent.graph.invalidateDisplays()
  }, [props, graphComponent])

  return useCallback(() => propsRef.current, [])
}
