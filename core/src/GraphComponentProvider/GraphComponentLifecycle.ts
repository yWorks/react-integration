import { GraphComponent } from '@yfiles/yfiles'

type ReadySubscription = {
  callback: (graphComponent: GraphComponent) => void | (() => void)
  cleanup?: () => void
}

type GraphComponentLifecycle = {
  subscriptions: Set<ReadySubscription>
  host?: HTMLElement
  initialized: boolean
  disposed: boolean
}

const graphComponentLifecycles = new WeakMap<GraphComponent, GraphComponentLifecycle>()

export function createProvidedGraphComponent(): GraphComponent {
  const graphComponent = new GraphComponent()
  graphComponent.htmlElement.style.width = '100%'
  graphComponent.htmlElement.style.height = '100%'
  graphComponentLifecycles.set(graphComponent, {
    subscriptions: new Set(),
    initialized: false,
    disposed: false,
  })
  return graphComponent
}

function getLifecycle(graphComponent: GraphComponent): GraphComponentLifecycle {
  const lifecycle = graphComponentLifecycles.get(graphComponent)
  if (!lifecycle) {
    throw new Error('GraphComponent must be created by GraphComponentProvider.')
  }
  return lifecycle
}

/** Attaches a provided graph component and runs its initialization and ready callbacks. */
export function attachGraphComponent(
  graphComponent: GraphComponent,
  host: HTMLElement,
  onInit?: (graphComponent: GraphComponent) => void,
): void {
  const lifecycle = getLifecycle(graphComponent)
  if (lifecycle.disposed) {
    throw new Error('Cannot attach a disposed GraphComponent.')
  }
  if (lifecycle.host) {
    if (lifecycle.host !== host) {
      throw new Error('Only one GraphView can be attached to a GraphComponent at a time.')
    }
    return
  }

  lifecycle.host = host
  try {
    host.prepend(graphComponent.htmlElement)
    if (!lifecycle.initialized) {
      lifecycle.initialized = true
      onInit?.(graphComponent)
    }
    for (const subscription of [...lifecycle.subscriptions]) {
      if (lifecycle.subscriptions.has(subscription)) {
        activate(graphComponent, subscription)
      }
    }
  } catch (error) {
    try {
      detachGraphComponent(graphComponent, host)
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'GraphComponent attachment failed.')
    }
    throw error
  }
}

/** Detaches a graph component and runs cleanup for its active ready callbacks. */
export function detachGraphComponent(graphComponent: GraphComponent, host?: HTMLElement): void {
  const lifecycle = getLifecycle(graphComponent)
  if (!lifecycle.host || (host && lifecycle.host !== host)) {
    return
  }

  lifecycle.host = undefined
  const errors: unknown[] = []
  for (const subscription of [...lifecycle.subscriptions]) {
    try {
      deactivate(subscription)
    } catch (error) {
      errors.push(error)
    }
  }
  graphComponent.htmlElement.remove()
  if (errors.length > 0) {
    throw new AggregateError(errors, 'GraphComponent detach cleanup failed.')
  }
}

/** Registers work for each active view attachment; the returned function unregisters it. */
export function subscribeGraphComponent(
  graphComponent: GraphComponent,
  callback: (graphComponent: GraphComponent) => void | (() => void),
): () => void {
  const lifecycle = getLifecycle(graphComponent)
  if (lifecycle.disposed) {
    throw new Error('Cannot subscribe to a disposed GraphComponent.')
  }
  const subscription: ReadySubscription = { callback }
  lifecycle.subscriptions.add(subscription)
  try {
    if (lifecycle.host) {
      activate(graphComponent, subscription)
    }
  } catch (error) {
    lifecycle.subscriptions.delete(subscription)
    try {
      deactivate(subscription)
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'GraphComponent ready callback failed.')
    }
    throw error
  }
  return (): void => {
    lifecycle.subscriptions.delete(subscription)
    deactivate(subscription)
  }
}

/** Disposes the lifecycle and yFiles resources associated with a provided graph component. */
export function disposeGraphComponent(graphComponent: GraphComponent): void {
  const lifecycle = getLifecycle(graphComponent)
  if (lifecycle.disposed) return
  lifecycle.disposed = true
  const errors: unknown[] = []
  try {
    detachGraphComponent(graphComponent)
  } catch (error) {
    errors.push(error)
  }
  try {
    graphComponent.cleanUp()
  } catch (error) {
    errors.push(error)
  }
  lifecycle.subscriptions.clear()
  if (errors.length > 0) {
    throw new AggregateError(errors, 'GraphComponent disposal failed.')
  }
}

/** Runs attachment work and retains its cleanup only while the view stays attached. */
function activate(graphComponent: GraphComponent, subscription: ReadySubscription): void {
  const lifecycle = getLifecycle(graphComponent)
  if (!lifecycle.host || !lifecycle.subscriptions.has(subscription)) return
  const cleanup = subscription.callback(graphComponent) ?? undefined
  if (cleanup != null && typeof cleanup !== 'function') {
    throw new TypeError(
      'GraphComponent ready callback must return a cleanup function or undefined.',
    )
  }
  if (lifecycle.host && lifecycle.subscriptions.has(subscription)) {
    subscription.cleanup = cleanup
  } else {
    subscription.cleanup = cleanup
    deactivate(subscription)
  }
}

/** Clears and runs attachment cleanup once. */
function deactivate(subscription: ReadySubscription): void {
  const cleanup = subscription.cleanup
  subscription.cleanup = undefined
  cleanup?.()
}
