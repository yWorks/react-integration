import type { ReactElement } from 'react'
import type { LabelComponentProps } from '@yfiles/react-integration'
import type { TrafficLevel, TrafficReading, TrafficState } from './traffic-state.ts'

type TrafficLabelTag = { edgeId: string }

export function NetworkTrafficLabel({
  tag,
  traffic,
}: LabelComponentProps<TrafficLabelTag, { traffic: TrafficState }>): ReactElement {
  const reading = tag ? traffic[tag.edgeId] : undefined
  const level: TrafficLevel = reading?.state ?? 'normal'
  return (
    <div className={`network-traffic-label ${level}`}>
      <span className="network-traffic-dot" />
      <strong>{reading?.rate ?? 0}</strong>
      <small>req/s</small>
    </div>
  )
}

export function NetworkTrafficOverlay({ reading }: { reading?: TrafficReading }): ReactElement {
  const level = reading?.state ?? 'normal'
  return (
    <div className="network-traffic-overlay-card">
      <span className="network-traffic-overlay-caption">LATEST EDGE RATE · OVERLAY</span>
      <div className={`network-traffic-overlay-content ${level}`}>
        <span className="network-traffic-dot" />
        <strong>{reading?.rate ?? 0}</strong>
        <small>req/s</small>
      </div>
    </div>
  )
}
