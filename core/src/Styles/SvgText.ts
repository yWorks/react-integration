import {
  type ColorConvertible,
  Font,
  FontStyle,
  type FontStyleStringValues,
  Size,
  TextDecorations,
  type TextDecorationsStringValues,
  TextRenderSupport,
  TextWrapping,
  type TextWrappingStringValues,
} from '@yfiles/yfiles'

import type { ReactSVGElement } from 'react'
import { createElement, useEffect, useId, useRef } from 'react'

/** Props for {@link SvgText}, which measures and renders wrapped text inside an SVG group. */
export type SvgTextProps = {
  /** Horizontal position of the text group.
   * @remarks
   * Defaults to `0`. */
  x?: number
  /** Vertical position of the text group.
   * @remarks
   * Defaults to `0`. */
  y?: number
  /** Available text width for measurement and wrapping.
   * @remarks
   * Unset means no width limit. */
  width?: number
  /** Available text height for measurement and wrapping.
   * @remarks
   * Unset means no height limit. */
  height?: number
  /** Clip rendered text to the width and height bounds.
   * @remarks
   * Defaults to `false`. */
  clip?: boolean
  /**
   * Horizontal text anchor: `'start'` places it at the left edge, `'center'` at the midpoint, and
   * `'end'` at the right edge.
   * @remarks
   * Defaults to `'start'`.
   */
  horizontalAlignment?: 'start' | 'center' | 'end'
  /**
   * Places the measured text at the top, center, or bottom of its bounds.
   * @remarks
   * Defaults to `'top'`.
   */
  verticalAlignment?: 'top' | 'center' | 'bottom'
  /** SVG fill color for the text. */
  fill?: ColorConvertible
  /** Text content.
   * @remarks
   *  Values are converted to strings. Defaults to an empty string. */
  content?: string | number | boolean
  /** SVG opacity for the text. */
  opacity?: number
  /** Whether to render the text.
   * @remarks
   * Defaults to `true`. */
  visible?: boolean
  /** yFiles text wrapping mode.
   * @remarks
   * Defaults to `wrap-character-ellipsis`. */
  wrapping?: TextWrappingStringValues
  /** SVG transform applied to the outer text group. */
  transform?: string
  /** Font family used to measure and render the text. */
  fontFamily?: string
  /** Font size used to measure and render the text. */
  fontSize?: string | number
  /** Font weight used to measure and render the text. */
  fontWeight?: string
  /** Font style used to measure and render the text. */
  fontStyle?: FontStyleStringValues
  /** Text decoration used to measure and render the text. */
  textDecoration?: TextDecorationsStringValues
  /** Line spacing used to measure and render the text. */
  lineSpacing?: string | number
}

/**
 * Measures and renders text as native SVG inside an SVG node or label visual, using yFiles
 * {@link @yfiles/yfiles.TextRenderSupport} for wrapping and layout.
 *
 * @remarks
 * `width` and `height` constrain text measurement and wrapping. Without either bound, that dimension
 * is unlimited; set `clip` to render an SVG clip path for the supplied bounds. The component returns
 * an empty group when `visible` is `false`, and converts `content` to a string before measuring it.
 * Use it inside an SVG component style when multiline or wrapped text must remain vector content.
 *
 * @example
 * ```tsx
 * import {
 *   SvgComponentNodeStyle,
 *   SvgText,
 *   type NodeComponentProps,
 * } from '@yfiles/react-integration'
 *
 * type NodeTag = { description?: string }
 *
 * function NodeVisual({ node, tag }: NodeComponentProps<NodeTag>) {
 *
 *   return (
 *     <g>
 *       <rect width={node.layout.width} height={node.layout.height} fill="#eef2f7" />
 *       <SvgText
 *         x={6}
 *         y={6}
 *         width={node.layout.width - 12}
 *         height={node.layout.height - 12}
 *         content={tag.description ?? 'Graph node'}
 *         wrapping="wrap-word"
 *       />
 *     </g>
 *   )
 * }
 *
 * const nodeStyle = new SvgComponentNodeStyle<NodeTag>({ component: NodeVisual })
 * ```
 */
export function SvgText(props: SvgTextProps): ReactSVGElement {
  const textRef = useRef<SVGTextElement>(null)

  const clipId = useId()

  const dx =
    props.horizontalAlignment === 'end'
      ? Number(props.width)
      : props.horizontalAlignment === 'center'
        ? Number(props.width) * 0.5
        : 0
  const dy =
    props.verticalAlignment === 'bottom'
      ? Number(props.height)
      : props.verticalAlignment === 'center'
        ? Number(props.height) * 0.5
        : 0

  useEffect(() => {
    const textElement = textRef.current
    if (textElement) {
      addText(
        props.content ?? '',
        props.width,
        props.height,
        props.fontFamily,
        props.fontSize,
        props.fontWeight,
        props.fontStyle,
        props.textDecoration,
        props.lineSpacing,
        props.wrapping,
        textElement,
      )
    }
  }, [
    props.content,
    props.width,
    props.height,
    props.clip,
    props.fontFamily,
    props.fontSize,
    props.fontWeight,
    props.fontStyle,
    props.textDecoration,
    props.lineSpacing,
    props.wrapping,
  ])

  const clipPathUrl = props.clip ? `url(#${clipId})` : undefined

  /*
    Since the JSX compiler is only available at runtime, we use the non-JSX version of the following template:
    props.visible !== false ? (
      <g transform={props.transform}>
        <g transform={`translate(${props.x ?? 0} ${props.y ?? 0})`}>
          <text
            ref={textRef}
            dy="1em"
            transform={`translate(${dx} 0)`}
            textAnchor={props.align}
            fill={props.fill}
            opacity={props.opacity}
            clipPath={clipPathUrl}
          ></text>
          {clipPathUrl && (
            <clipPath id={clipId}>
              <rect width={props.width} height={props.height} x={-dx}></rect>
            </clipPath>
          )}
        </g>
      </g>
    ) : (
      <g></g>
    )
   */
  return props.visible !== false
    ? createElement(
        'g',
        { transform: props.transform },
        createElement(
          'g',
          { transform: `translate(${props.x ?? 0} ${props.y ?? 0})` },
          createElement('text', {
            ref: textRef,
            dy: '1em',
            transform: `translate(${dx} ${dy})`,
            textAnchor:
              props.horizontalAlignment === 'center'
                ? 'middle'
                : props.horizontalAlignment === 'end'
                  ? 'end'
                  : 'start',
            fill: props.fill,
            opacity: props.opacity,
            clipPath: clipPathUrl,
          }),
          clipPathUrl &&
            createElement(
              'clipPath',
              { id: clipId },
              createElement('rect', { width: props.width, height: props.height, x: -dx }),
            ),
        ),
      )
    : createElement('g', null)
}

function addText(
  value: string | number | boolean,
  w: number | undefined,
  h: number | undefined,
  fontFamily: string | undefined,
  fontSize: string | number | undefined,
  fontWeight: string | undefined,
  fontStyle: FontStyleStringValues | undefined,
  textDecoration: TextDecorationsStringValues | undefined,
  lineSpacing: string | number | undefined,
  wrapping: TextWrappingStringValues | undefined,
  textElement: SVGTextElement | undefined,
): SVGTextElement | null {
  if (
    !textElement ||
    textElement.nodeType !== Node.ELEMENT_NODE ||
    textElement.nodeName !== 'text'
  ) {
    return null
  }

  const text = String(value)
  // create the font which determines the visual text properties
  const fontSettings: {
    fontFamily?: string
    fontSize?: number
    fontWeight?: string
    fontStyle?: FontStyle
    textDecoration?: TextDecorations
    lineSpacing?: number
  } = {}
  if (typeof fontFamily !== 'undefined') {
    fontSettings.fontFamily = fontFamily
  }
  if (typeof fontSize !== 'undefined') {
    fontSettings.fontSize = Number(fontSize)
  }
  if (typeof fontStyle !== 'undefined') {
    fontSettings.fontStyle = FontStyle.from(fontStyle)
  }
  if (typeof fontWeight !== 'undefined') {
    fontSettings.fontWeight = fontWeight
  }
  if (typeof textDecoration !== 'undefined') {
    fontSettings.textDecoration = TextDecorations.from(textDecoration)
  }
  if (typeof lineSpacing !== 'undefined') {
    fontSettings.lineSpacing = Number(lineSpacing)
  }
  const font = new Font(fontSettings)
  let textWrapping: TextWrapping = TextWrapping.WRAP_CHARACTER_ELLIPSIS

  if (typeof wrapping !== 'undefined' && wrapping !== null) {
    textWrapping = TextWrapping.from(wrapping)
  }

  if (typeof w === 'undefined' || w === null) {
    w = Number.POSITIVE_INFINITY
  }
  if (typeof h === 'undefined' || h === null) {
    h = Number.POSITIVE_INFINITY
  }

  // do the text wrapping
  // This sample uses the strategy WRAP_CHARACTER_ELLIPSIS. You can use any other setting.
  TextRenderSupport.addText(textElement, text, font, new Size(Number(w), Number(h)), textWrapping)

  return textElement
}
