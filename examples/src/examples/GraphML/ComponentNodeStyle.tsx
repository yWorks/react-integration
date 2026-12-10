import { type ReactElement } from 'react'
import { type NodeComponentProps, SvgComponentNodeStyle, SvgText } from '@yfiles/react-integration'
import { type DemoTag } from '../graph.ts'

type NodeProps = NodeComponentProps<DemoTag>

export const componentNodeStyle = new SvgComponentNodeStyle<DemoTag>({ component: CustomNode })

function CustomNode({ node, tag }: NodeProps): ReactElement {
  const title = tag?.name ?? 'Node'
  const description = tag?.description ?? 'Graph node'
  const { width, height } = node.layout

  return (
    <g style={{ userSelect: 'none', cursor: 'pointer' }}>
      <rect width={width} height={height} rx={8} fill="#ffffff" stroke="#d5e1e8" strokeWidth="1" />
      <circle cx={24} cy={height / 2} r={15} fill={'#b9def0'} />
      <text
        x={24}
        y={height / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fill="#16324f"
        fontWeight={700}
        fontSize={13}
        fontFamily="sans-serif"
      >
        {title.charAt(0).toUpperCase()}
      </text>
      <text x={48} y={20} fill="#16324f" fontWeight={700} fontSize={12} fontFamily="sans-serif">
        {title}
      </text>
      <SvgText
        x={48}
        y={25}
        width={width - 54}
        height={height - 27}
        clip
        fill="#557087"
        content={description}
        wrapping="wrap-word"
        fontSize={10}
        fontFamily="sans-serif"
      />
    </g>
  )
}
