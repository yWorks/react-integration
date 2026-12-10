import { type ReactElement, useMemo } from 'react'
import { type JsonGraphData } from './JsonDataSource.tsx'

export type JsonViewerProps = {
  graphData: JsonGraphData
}

export function JsonViewer({ graphData }: JsonViewerProps): ReactElement {
  const jsonText = useMemo(() => JSON.stringify(graphData, null, 2), [graphData])

  return <textarea value={jsonText} readOnly spellCheck={false} aria-label="JSON Data" />
}

export default JsonViewer
