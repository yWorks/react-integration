import type { GraphComponent } from '@yfiles/yfiles'
import {
  createContext,
  type ReactElement,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  createProvidedGraphComponent,
  disposeGraphComponent,
  subscribeGraphComponent,
} from './GraphComponentLifecycle.ts'

const GraphComponentContext = createContext<GraphComponent | null>(null)

/**
 * Runs setup whenever the nearest {@link GraphView} is attached and runs its cleanup when that view
 * detaches.
 *
 * @remarks
 * The callback receives the {@link @yfiles/yfiles.GraphComponent}. It runs immediately if a view is
 * already attached, and runs again whenever a view later attaches to the same provider. If the
 * callback returns a cleanup function, it runs when that attachment ends. The hook also removes the
 * subscription when its component unmounts or the callback changes.
 *
 * Keep the callback stable with `useCallback` when it should not be restarted by prop changes.
 *
 * @note
 * Do not rely on the teardown order between this graph owner and components that use the {@link @yfiles/yfiles.GraphComponent}.
 * A component's cleanup may run after the {@link @yfiles/yfiles.GraphComponent} has been disposed; check that any {@link @yfiles/yfiles.GraphComponent} members
 * accessed during cleanup are still available.
 *
 * @example
 * const [element] = useState(() => {
 *   const host = document.createElement('div')
 *   host.className = 'detach-attach-host'
 *   return host
 * })
 * const [selected, setSelected] = useState<IModelItem | undefined>()
 *
 * useGraphComponentReady(
 *   useCallback(
 *     (graphComponent: GraphComponent): (() => void) => {
 *       const abortController = new AbortController()
 *       const updateSelected = (): void => {
 *         // some effect dependent on selection
 *       }
 *       graphComponent.inputMode!.addEventListener('multi-selection-finished', updateSelected, {
 *         signal: abortController.signal,
 *       })
 *
 *       return (): void => abortController.abort()
 *     },
 *     [element],
 *   )
 * )
 *
 * @param callback The callback to run when the graph component is ready.
 */
export function useGraphComponentReady(
  callback: (graphComponent: GraphComponent) => void | (() => void),
): void {
  const graphComponent = useGraphComponentInternal()
  useEffect(
    () => (graphComponent ? subscribeGraphComponent(graphComponent, callback) : undefined),
    [graphComponent, callback],
  )
}

/**
 * Returns the graph component from the nearest {@link GraphComponentProvider} or {@link GraphView}.
 *
 * @remarks
 * Gets the graph component from the nearest {@link GraphComponentProvider}. If no explicit provider
 * is supplied, {@link GraphView} creates one internally. This hook throws if the component is not
 * rendered under either a provider or a view.
 *
 * @example
 * ```tsx
 * const openPopover = (item: IModelItem): void => {
 *   //open a popover
 * }
 *
 * const graphComponent = useGraphComponent()
 * useEffect(() => {
 *   const inputMode = graphComponent.inputMode as GraphInputMode | null
 *   if (!inputMode) return
 *
 *   const onItemClicked = (event: ItemClickedEventArgs<IModelItem>): void => {
 *     if (event.item instanceof INode) {
 *       event.handled = true
 *       openPopover(event.item)
 *     }
 *   }
 *
 *   inputMode.addEventListener('item-clicked', onItemClicked)
 *
 *   return (): void => {
 *     inputMode.removeEventListener('item-clicked', onItemClicked)
 *   }
 * }, [graphComponent, openPopover])
 * ```
 *
 * @note
 * Do not rely on the teardown order between this graph owner and components that use the {@link @yfiles/yfiles.GraphComponent}.
 * A component's cleanup may run after the {@link @yfiles/yfiles.GraphComponent} has been disposed; check that any {@link @yfiles/yfiles.GraphComponent} members
 * accessed during cleanup are still available.
 *
 * @returns {GraphComponent} the graph component provided by the nearest {@link GraphComponentProvider} or {@link GraphView}
 *
 * @throws {Error} if no graph component is provided
 *
 * @see {@link GraphComponentProvider}
 */
export function useGraphComponent(): GraphComponent {
  const graphComponent = useContext(GraphComponentContext)

  if (!graphComponent) {
    throw new Error(
      'No GraphComponent found in context. Wrap your component tree in a GraphComponentProvider.',
    )
  }

  return graphComponent
}

/**
 * Returns the graph component provided by the nearest {@link GraphComponentProvider} or {@link GraphView} or null.
 * This is for internal use only.
 */
export function useGraphComponentInternal(): GraphComponent | null {
  return useContext(GraphComponentContext)
}

type GraphComponentProviderProps<T = unknown> = T & {
  /**
   * Child elements rendered with access to the provider's {@link @yfiles/yfiles.GraphComponent}.
   */
  children?: ReactNode | ReactNode[]
}

/**
 * Creates and provides a {@link @yfiles/yfiles.GraphComponent} instance to child components via React context.
 *
 * @remarks
 * The provider owns and disposes the graph component when it unmounts. Descendant components can
 * access it with {@link useGraphComponent}; a descendant {@link GraphView} attaches its yFiles
 * element to a sized host. This lets sibling components such as toolbars or sidebars work with the
 * same graph, and lets the graph survive while a view is temporarily unmounted.
 *
 * @example
 * Here, the toolbar element has access to the graph component via {@link useGraphComponent}
 * ```tsx
 * import { GraphComponentProvider, GraphView } from '@yfiles/react-integration'
 *
 * function App() {
 *   return (
 *     <GraphComponentProvider>
 *       <Toolbar />
 *       <GraphView />
 *     </GraphComponentProvider>
 *   )
 * }
 * ```
 * @see {@link useGraphComponent}
 */
export function GraphComponentProvider(props: GraphComponentProviderProps): ReactElement | null {
  const { children } = props
  const [graphComponent, setGraphComponent] = useState<GraphComponent | null>(null)

  useEffect(() => {
    const component = createProvidedGraphComponent()

    // oxlint-disable-next-line react/set-state-in-effect
    setGraphComponent(component)

    return (): void => {
      disposeGraphComponent(component)
    }
  }, [])

  if (!graphComponent) {
    return null
  }
  return (
    <GraphComponentContext.Provider value={graphComponent}>
      {children}
    </GraphComponentContext.Provider>
  )
}
