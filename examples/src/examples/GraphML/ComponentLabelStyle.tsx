import { type ReactElement } from 'react'
import { Size } from '@yfiles/yfiles'
import { type LabelComponentProps, SvgComponentLabelStyle } from '@yfiles/react-integration'
import { type DemoTag } from '../graph.ts'

type LabelProps = LabelComponentProps<DemoTag>

export const componentLabelStyle = new SvgComponentLabelStyle<DemoTag>({
  component: CustomLabel,
  size: new Size(130, 34),
})

function CustomLabel({ label, tag }: LabelProps): ReactElement {
  const progress = typeof tag?.progress === 'number' ? tag.progress : 75
  const { width, height } = label.layout
  const progressWidth = Math.max(0, Math.min(width - 16, (width - 16) * (progress / 100)))

  return (
    <g style={{ userSelect: 'none' }}>
      <rect width={width} height={height} rx={8} fill="#ffffff" stroke="#c6d5df" strokeWidth="1" />
      <text
        x={8}
        y={15}
        fill="#16324f"
        fontWeight={600}
        fontSize={11}
        fontFamily="sans-serif"
        dominantBaseline="middle"
      >
        {label.text}
      </text>
      <rect x={width - 34} y={6} width={26} height={14} rx={4} fill="#eaf1f6" />
      <text
        x={width - 21}
        y={14}
        fill="#43617b"
        fontWeight={700}
        fontSize={9}
        fontFamily="sans-serif"
        textAnchor="middle"
        dominantBaseline="middle"
      >
        {`${progress}%`}
      </text>
      <rect x={8} y={height - 8} width={width - 16} height={4} rx={2} fill="#e6edf2" />
      <rect x={8} y={height - 8} width={progressWidth} height={4} rx={2} fill={'#2878a8'} />
    </g>
  )
}
