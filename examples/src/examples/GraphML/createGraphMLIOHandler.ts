import { GraphMLIOHandler } from '@yfiles/yfiles'
import { componentNodeStyle } from './ComponentNodeStyle.tsx'
import { componentLabelStyle } from './ComponentLabelStyle.tsx'

const style2id: Map<string, any> = new Map<string, any>()
const id2style: Map<any, string> = new Map<any, string>()

function register(entries: Record<string, any>): void {
  Object.entries(entries).forEach(([key, value]) => {
    style2id.set(value, key)
    id2style.set(key, value)
  })
}

register({ componentNodeStyle, componentLabelStyle })

export function createGraphMLIOHandler(): GraphMLIOHandler {
  const handler = new GraphMLIOHandler()
  handler.addEventListener('query-reference-id', (event) => {
    const id = style2id.get(event.value)
    if (id) {
      event.referenceId = id
    }
  })

  handler.addEventListener('resolve-reference', (event) => {
    const style = id2style.get(event.referenceId)
    if (style) {
      event.value = style
    }
  })

  return handler
}
