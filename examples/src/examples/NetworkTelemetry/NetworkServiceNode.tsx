import {NodeComponentProps} from '@yfiles/react-integration'
import {ServiceNodeState} from './NetworkTelemetryExample.tsx'
import {Service} from './data.ts'
import {ReactElement} from "react";

export function NetworkServiceNode({
  tag,
  selectedServiceId,
}: NodeComponentProps<Service, ServiceNodeState>): ReactElement {
  const selected = selectedServiceId === tag.id
  return (
    <div className={`service-node-card${selected ? ' selected' : ''}`}>
      <span
        className="service-node-accent"
        style={{ backgroundColor: tag.color ?? '#2878a8' }}
        aria-hidden="true"
      />
      <span className="service-node-status" aria-hidden="true" />
      <strong>{tag.name}</strong>
      <small>{tag.description}</small>
    </div>
  )
}
