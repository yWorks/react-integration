import { useState, type ReactElement } from 'react'
import { SvgText } from '../../index.ts'

const sentence = 'Alpha beta gamma delta epsilon zeta eta theta'
const overflow = 'This text extends beyond the clipping rectangle'

export default function SvgTextScenario(): ReactElement {
  const [content, setContent] = useState('Short')
  const [visible, setVisible] = useState(true)
  const [updated, setUpdated] = useState(false)

  return (
    <main>
      <button type="button" onClick={() => setContent('A much longer updated text')}>
        Change content
      </button>
      <button type="button" onClick={() => setVisible(false)}>Hide text</button>
      <button type="button" onClick={() => { setVisible(true); setUpdated(true) }}>
        Show updated text
      </button>
      <svg width="800" height="700" xmlns="http://www.w3.org/2000/svg">
        <g data-testid="unbounded">
          <SvgText content={sentence} fontFamily="Arial" fontSize={16} wrapping="none" />
        </g>
        <g data-testid="wrapped" transform="translate(0 60)">
          <SvgText content={sentence} width={100} height={180} fontFamily="Arial" fontSize={16} wrapping="wrap-word" />
        </g>
        <g data-testid="height-limited" transform="translate(120 60)">
          <SvgText content={sentence} width={100} height={40} fontFamily="Arial" fontSize={16} wrapping="wrap-word" />
        </g>
        <g data-testid="spaced" transform="translate(240 60)">
          <SvgText content={sentence} width={100} height={300} fontFamily="Arial" fontSize={16} lineSpacing="1" wrapping="wrap-word" />
        </g>
        <g data-testid="clipped" transform="translate(0 260)">
          <SvgText content={overflow} width={80} height={30} clip wrapping="none" fontFamily="Arial" fontSize={16} />
        </g>
        <g data-testid="clipped-center" transform="translate(0 310)">
          <SvgText content={overflow} width={120} height={36} clip wrapping="none" horizontalAlignment="center" verticalAlignment="center" x={8} y={12} transform="scale(2)" fill="#336699" opacity={0.75} fontFamily="Arial" fontSize={16} />
        </g>
        <g data-testid="start" transform="translate(0 400)">
          <SvgText content="Alignment" width={200} height={80} wrapping="none" fontFamily="Arial" fontSize={16} />
        </g>
        <g data-testid="center" transform="translate(220 400)">
          <SvgText content="Alignment" width={200} height={80} wrapping="none" horizontalAlignment="center" verticalAlignment="center" fontFamily="Arial" fontSize={16} />
        </g>
        <g data-testid="end" transform="translate(440 400)">
          <SvgText content="Alignment" width={200} height={80} wrapping="none" horizontalAlignment="end" verticalAlignment="bottom" fontFamily="Arial" fontSize={16} />
        </g>
        <g data-testid="small" transform="translate(0 500)">
          <SvgText content="Typography" wrapping="none" fontFamily="Arial" fontSize={12} />
        </g>
        <g data-testid="large" transform="translate(0 530)">
          <SvgText content="Typography" wrapping="none" fontFamily="Arial" fontSize="24" fontWeight="bold" fontStyle="italic" textDecoration="underline" />
        </g>
        <g data-testid="changing" transform="translate(0 590)">
          <SvgText content={content} wrapping="none" fontFamily="Arial" fontSize={16} />
        </g>
        <g data-testid="visibility" transform="translate(0 630)">
          <SvgText content={updated ? 'Shown again' : 'Initially visible'} visible={visible} wrapping="none" />
        </g>
        <g data-testid="initially-hidden">
          <SvgText content="Initially hidden" visible={false} />
        </g>
        <g data-testid="number"><SvgText content={42} /></g>
        <g data-testid="boolean"><SvgText content={false} /></g>
      </svg>
    </main>
  )
}