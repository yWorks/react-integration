import { Size } from '@yfiles/yfiles'
import { DemoTag, type StyleState, type NodeProps } from './StyleStateExample.tsx'
import { type ReactElement, CSSProperties } from 'react'
import {
  HtmlComponentLabelStyle,
  HtmlComponentNodeStyle,
  type LabelComponentProps,
  type PropsProvider,
} from '@yfiles/react-integration'

export type MetricCardTag = {
  title?: string
  subtitle?: string
  icon?: string
  initialValue?: number
  sourceShare?: number
  targetShare?: number
}
export type MetricCardLabelProps = LabelComponentProps<MetricCardTag, StyleState>

export function MetricCardLabel({ label, tag, color, metric }: MetricCardLabelProps): ReactElement {
  const accentColor = color ?? '#2878a8'
  const currentMetric = metric ?? 0.65
  const primaryValue = Math.min(Math.max(currentMetric, 0), 1)
  const primaryPercent = Math.round(primaryValue * 100)
  const inversePercent = 100 - primaryPercent

  const radius = 13
  const circumference = 2 * Math.PI * radius
  const strokeOffset = circumference * (1 - primaryValue)

  return (
    <div className="metric-card-label">
      <div className="metric-card-icon">{tag?.icon}</div>
      <div className="metric-card-content">
        <div className="metric-card-title">{label.text}</div>
        <div className="metric-card-stats">
          {primaryPercent}% / {inversePercent}%
        </div>
      </div>
      <div className="metric-card-chart">
        <svg
          viewBox="0 0 32 32"
          width="32"
          height="32"
          style={{ transform: 'rotate(-90deg)', overflow: 'visible' }}
        >
          <circle cx="16" cy="16" r={radius} fill="none" stroke="#f4c6d7" strokeWidth="3.5" />
          <circle
            cx="16"
            cy="16"
            r={radius}
            fill="none"
            stroke={accentColor}
            strokeWidth="3.5"
            strokeDasharray={circumference}
            strokeDashoffset={strokeOffset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          />
        </svg>
      </div>
    </div>
  )
}

export function metricCardLabelStyle(
  propsProvider: PropsProvider<StyleState>,
): HtmlComponentLabelStyle<MetricCardTag, StyleState> {
  return new HtmlComponentLabelStyle({
    component: MetricCardLabel,
    size: new Size(160, 48),
    propsProvider,
  })
}

function renderHtmlNode({ node, tag, color, selectedNodes }: NodeProps): ReactElement {
  const selected = selectedNodes?.includes(node)
  return (
    <div
      className={`style-state-node${selected ? ' selected' : ''}`}
      style={
        {
          '--node-accent': color,
        } as CSSProperties
      }
    >
      <span className="style-state-node-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="4" y="4" width="16" height="6" rx="2" />
          <rect x="4" y="14" width="16" height="6" rx="2" />
          <path d="M8 7h.01M8 17h.01" />
          <path d="M12 7h5M12 17h5" />
        </svg>
      </span>
      <span className="style-state-node-copy">
        <span className="style-state-node-meta">
          <span className="style-state-node-kind">NODE</span>
          <span className="style-state-node-accent" aria-hidden="true" />
        </span>
        <strong>{tag.name}</strong>
      </span>
    </div>
  )
}

export function styleStateNodeStyle(
  propsProvider: PropsProvider<StyleState>,
): HtmlComponentNodeStyle<DemoTag, StyleState> {
  return new HtmlComponentNodeStyle({
    component: renderHtmlNode,
    propsProvider,
  })
}
