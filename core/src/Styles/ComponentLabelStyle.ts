import {
  BaseClass,
  type Constructor,
  GeneralPath,
  HtmlVisual,
  IBoundsProvider,
  type ICanvasContext,
  IHitTestable,
  type IInputModeContext,
  type ILabel,
  ILabelStyle,
  ILabelStyleRenderer,
  ILassoTestable,
  ILookup,
  IMarqueeTestable,
  type IRenderContext,
  IVisibilityTestable,
  IVisualCreator,
  LabelStyleBase,
  type Point,
  type Rect,
  Size,
  type SizeConvertible,
  SvgVisual,
  type TaggedHtmlVisual,
  type TaggedSvgVisual,
  type Visual,
} from '@yfiles/yfiles'
import { type ComponentType, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { type PropsProvider } from './PropsProvider.ts'

/**
 * Props passed to the React component rendered by {@link SvgComponentLabelStyle}
 * or {@link HtmlComponentLabelStyle}.
 *
 * @remarks
 * Additionally, when using {@link ComponentLabelStyleOptions.propsProvider}, the style will provide
 * the spread return value object to the React component.
 *
 * @typeParam TTag - Type of the label's tag.
 * @typeParam TCustomProps - Type of the {@link ComponentLabelStyleOptions.propsProvider} return object.
 */
export type LabelComponentProps<TTag = unknown, TCustomProps extends object = {}> = {
  /**
   * The label instance for which the style is rendered.
   */
  label: ILabel
  /**
   * The current zoom of the {@link @yfiles/yfiles.GraphComponent}.
   */
  zoom: number
  /**
   * The labels' tag object.
   */
  tag: TTag
} & TCustomProps

type Cache<TTag = unknown, TCustomProps extends object = {}> = {
  props: LabelComponentProps<TTag, TCustomProps>
  root: Root
}

type HtmlLabelVisual = TaggedHtmlVisual<HTMLDivElement, Cache>
type SvgLabelVisual = TaggedSvgVisual<SVGGElement, Cache>
type ComponentLabelStyleVisual = HtmlLabelVisual | SvgLabelVisual
type ComponentLabelStyle = HtmlComponentLabelStyle | SvgComponentLabelStyle

function unmountReact(
  _context: IRenderContext,
  removedVisual: Visual,
  dispose: boolean,
): Visual | null {
  if (!dispose) {
    return removedVisual
  }
  const visual = removedVisual as ComponentLabelStyleVisual
  setTimeout(() => visual.tag.root.unmount(), 0)
  return null
}

/**
 * Configuration options for {@link HtmlComponentLabelStyle} and {@link SvgComponentLabelStyle}.
 *
 * @typeParam TTag - Type of the label's tag.
 * @typeParam TCustomProps - Additional props supplied to the React component.
 */
export type ComponentLabelStyleOptions<TTag = unknown, TCustomProps extends object = {}> = {
  /**
   * The React component used to render the label content.
   *
   * @remarks
   * It receives `label`, `zoom`, and `tag`
   * props, plus the additional props returned by `propsProvider`.
   * In SVG mode, render SVG content
   * in label-local coordinates.
   */
  component: ComponentType<LabelComponentProps<TTag, TCustomProps>>
  /**
   * Preferred size returned by the style for yFiles label layout.
   * @remarks
   * Defaults to `(100, 50)`.
   */
  size?: Size | SizeConvertible
} & (Exclude<keyof TCustomProps, 'label' | 'zoom' | 'tag'> extends never
  ? {
      /**
       * Optional provider supplying additional props to the React {@link ComponentLabelStyleOptions.component}.
       *
       * @remarks
       * It is called with the current yFiles render context when a visual is created or updated.
       */
      propsProvider?: PropsProvider<TCustomProps>
    }
  : {
      /**
       * Provider supplying additional props to the React {@link ComponentLabelStyleOptions.component}.
       *
       * @remarks
       * It is called with the current yFiles render context when a visual is created or updated.
       */
      propsProvider: PropsProvider<TCustomProps>
    })

/**
 * Base renderer of the {@link HtmlComponentLabelStyle} and {@link SvgComponentLabelStyle} that renders React components for yFiles labels.
 */
class ComponentLabelStyleRenderer<TTag, TCustomProps extends object = {}> extends BaseClass(
  ILabelStyleRenderer,
  IBoundsProvider,
  ILookup,
  IHitTestable,
  ILassoTestable,
  IMarqueeTestable,
  IVisibilityTestable,
  IVisualCreator,
) {
  private readonly visualType: 'html' | 'svg'
  private label!: ILabel
  private style!: ComponentLabelStyle

  constructor(visualType: 'html' | 'svg') {
    super()
    this.visualType = visualType
  }

  private createProps(context: IRenderContext): LabelComponentProps<TTag, TCustomProps> {
    return {
      label: this.label,
      zoom: context.zoom,
      tag: this.label.tag,
      ...(this.style.propsProvider?.() as object | undefined),
    } as LabelComponentProps<TTag, TCustomProps>
  }

  private configure(label: ILabel, style: ComponentLabelStyle): void {
    this.label = label
    this.style = style
  }

  createVisual(context: IRenderContext): ComponentLabelStyleVisual {
    const props = this.createProps(context)
    const element = createElement(this.style.component, props)

    if (this.visualType === 'html') {
      const div = document.createElement('div')
      const root = createRoot(div)
      root.render(element)
      const cache = { props, root } satisfies Cache<TTag, TCustomProps>
      const visual = HtmlVisual.from(div, cache)
      HtmlVisual.setLayout(visual.element, this.label.layout.bounds)
      context.setDisposeCallback(visual, unmountReact)
      return visual
    }

    const gElement = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    const root = createRoot(gElement)
    root.render(element)
    const cache = { props, root } satisfies Cache<TTag, TCustomProps>
    const visual = SvgVisual.from(gElement, cache)
    context.setDisposeCallback(visual, unmountReact)
    LabelStyleBase.createLayoutTransform(context, this.label.layout, true).applyTo(gElement)
    return visual
  }

  updateVisual(
    context: IRenderContext,
    oldVisual: ComponentLabelStyleVisual,
  ): ComponentLabelStyleVisual {
    const newProps = this.createProps(context)
    const cache = oldVisual.tag
    const oldPropsRecord = cache.props as Record<string, unknown>
    const newPropsRecord = newProps as Record<string, unknown>
    const oldKeys = Object.keys(oldPropsRecord)
    const newKeys = Object.keys(newPropsRecord)
    if (
      oldKeys.length !== newKeys.length ||
      oldKeys.some((key) => !Object.prototype.hasOwnProperty.call(newPropsRecord, key)) ||
      newKeys.some((key) => !Object.is(oldPropsRecord[key], newPropsRecord[key]))
    ) {
      cache.root.render(createElement(this.style.component, newProps))
      cache.props = newProps
    }

    if (this.visualType === 'html') {
      HtmlVisual.setLayout((oldVisual as HtmlLabelVisual).element, this.label.layout.bounds)
    } else {
      LabelStyleBase.createLayoutTransform(context, this.label.layout, true).applyTo(
        (oldVisual as SvgLabelVisual).svgElement,
      )
    }
    return oldVisual
  }

  getBounds(_context: ICanvasContext): Rect {
    return this.label.layout.bounds
  }

  getBoundsProvider(label: ILabel, style: ComponentLabelStyle): IBoundsProvider {
    this.configure(label, style)
    return this
  }

  getContext(label: ILabel, style: ComponentLabelStyle): ILookup {
    this.configure(label, style)
    return this
  }

  getHitTestable(label: ILabel, style: ComponentLabelStyle): IHitTestable {
    this.configure(label, style)
    return this
  }

  getLassoTestable(label: ILabel, style: ComponentLabelStyle): ILassoTestable {
    this.configure(label, style)
    return this
  }

  getMarqueeTestable(label: ILabel, style: ComponentLabelStyle): IMarqueeTestable {
    this.configure(label, style)
    return this
  }

  getPreferredSize(label: ILabel, style: ComponentLabelStyle): Size {
    this.configure(label, style)
    return this.style.size
  }

  getVisibilityTestable(label: ILabel, style: ComponentLabelStyle): IVisibilityTestable {
    this.configure(label, style)
    return this
  }

  getVisualCreator(label: ILabel, style: ComponentLabelStyle): IVisualCreator {
    this.configure(label, style)
    return this
  }

  isHit(context: IInputModeContext, location: Point): boolean {
    return this.label.layout.toOrientedRectangle().contains(location, context.hitTestRadius)
  }

  isInBox(context: IInputModeContext, rectangle: Rect): boolean {
    return rectangle.intersects(this.label.layout, context.hitTestRadius)
  }

  isInPath(context: IInputModeContext, lassoPath: GeneralPath): boolean {
    const path = new GeneralPath(4)
    path.appendRectangle(this.label.layout.bounds, false)
    return lassoPath.areaIntersects(path, context.hitTestRadius)
  }

  isVisible(_context: ICanvasContext, rectangle: Rect): boolean {
    return rectangle.intersects(this.label.layout.bounds)
  }

  lookup<T>(_type: Constructor<T>): T | null {
    return null
  }
}

/**
 * An {@link @yfiles/yfiles.ILabelStyle} implementation that renders its React component inside an SVG `<g>`.
 *
 * @remarks
 * It is recommended to use this style when the label should display more than plain text
 * with or without a background and with or without an icon (for example, rich interactive
 * widgets, complex structured content, or custom React components). Otherwise, the built-in
 * yFiles {@link @yfiles/yfiles.LabelStyle} is the better, more performant choice.
 *
 * Each label visual has its own React root and receives the label, zoom, tag, and any
 * {@link ComponentLabelStyleOptions.propsProvider | provided props}. The SVG group follows yFiles'
 * label-layout transform, so render in label-local coordinates. The style reports the preferred
 * size from its options to yFiles and updates the component when the visual's shallow props snapshot
 * changes; yFiles disposal unmounts the React root.
 *
 * ### Visual Type and Graph Export
 * - Choose this style when you want the component rendered as SVG; its visual can also be included
 *   in graph exports using yFiles' {@link @yfiles/yfiles.SvgExport}. Use {@link HtmlComponentLabelStyle}
 *   for HTML content that needs browser layout.
 * - When placing multiline or wrapped text in an SVG template, use {@link SvgText}.
 *
 * @example
 * ```tsx
 * import {
 *   SvgComponentLabelStyle,
 *   type LabelComponentProps,
 *   SvgText,
 * } from '@yfiles/react-integration'
 *
 * type LabelTag = { text: string }
 *
 * function LabelComponent({ tag }: LabelComponentProps<LabelTag>) {
 *   return (
 *     <g>
 *       <rect width={120} height={40} rx={5} fill="#eef2f7" stroke="#336699" />
 *       <SvgText
 *         content={tag.text}
 *         x={6}
 *         y={6}
 *         width={108}
 *         height={28}
 *         wrapping="wrap-word"
 *       />
 *     </g>
 *   )
 * }
 *
 * const labelStyle = new SvgComponentLabelStyle({ component: LabelComponent, size: [120, 40] })
 * ```
 *
 * @typeParam TTag - Type of the label's tag.
 * @typeParam TCustomProps - Type of the {@link ComponentLabelStyleOptions.propsProvider} return object.
 *
 * @see {@link SvgText}
 * @see {@link usePropsProvider}
 */
export class SvgComponentLabelStyle<
  TTag = unknown,
  TCustomProps extends object = {},
> extends BaseClass(ILabelStyle) {
  private readonly _renderer: ILabelStyleRenderer
  /**
   * The React component rendered for each label.
   *
   * @remarks
   * It receives the label, zoom, and tag,
   * together with any additional props returned by {@link ComponentLabelStyleOptions.propsProvider}.
   * Render SVG content in label-local coordinates.
   */
  readonly component: ComponentType<LabelComponentProps<TTag, TCustomProps>>
  /**
   * Supplies additional props to {@link component}.
   */
  readonly propsProvider?: PropsProvider<TCustomProps>
  /**
   * The preferred label size reported to yFiles.
   *
   * @remarks
   * Defaults to `(100, 50)` when omitted from the
   * constructor options.
   */
  readonly size: Size

  constructor(options: ComponentLabelStyleOptions<TTag, TCustomProps>) {
    super()
    this.component = options.component
    this.propsProvider = options.propsProvider
    this.size = Size.from(options.size ?? [100, 50])
    this._renderer = new ComponentLabelStyleRenderer('svg')
  }

  clone(): this {
    return Object.assign(Object.create(Object.getPrototypeOf(this)), this)
  }

  get renderer(): ILabelStyleRenderer {
    return this._renderer
  }
}

/**
 * An {@link @yfiles/yfiles.ILabelStyle} implementation that renders its React component inside an HTML `<div>`.
 *
 * @remarks
 * It is recommended to use this style when the label should display more than plain text
 * with or without a background and with or without an icon (for example, rich interactive
 * widgets, complex structured content, or custom React components). Otherwise, the built-in
 * yFiles {@link @yfiles/yfiles.LabelStyle} is the better, more performant choice.
 *
 * Each label visual has its own React root and receives the label, zoom, tag, and any
 * {@link ComponentLabelStyleOptions.propsProvider | provided props}. The HTML container is
 * positioned and sized to match the label's layout bounds. The style reports its configured
 * preferred size to yFiles and updates the component when the visual's shallow props snapshot
 * changes; yFiles disposal unmounts the React root. HTML visuals use browser layout and may require
 * yFiles HTML visual rasterization for export; use {@link SvgComponentLabelStyle} when SVG rendering
 * is a better fit for the content. Its visual can also be included in vector graph exports using
 * yFiles' {@link @yfiles/yfiles.SvgExport}.
 *
 * ### Visual Type and Graph Export
 * - Use {@link SvgComponentLabelStyle} when SVG rendering is a better fit for the content; its
 *   visual can also be included in vector graph exports using yFiles' {@link @yfiles/yfiles.SvgExport}.
 *   HTML visuals use browser HTML layout and may require HTML visual rasterization for export.
 *
 * @example
 * ```tsx
 * import {
 *   HtmlComponentLabelStyle,
 *   type LabelComponentProps,
 * } from '@yfiles/react-integration'
 *
 * type LabelTag = { text: string }
 *
 * function LabelComponent({ tag }: LabelComponentProps<LabelTag>) {
 *   return (
 *     <div>
 *       <i className="icon"/>
 *       <span>{tag.text}</span>
 *     </div>
 *   )
 * }
 *
 * const labelStyle = new HtmlComponentLabelStyle({ component: LabelComponent, size: [120, 40] })
 * ```
 *
 * @typeParam TTag - Type of the label's tag.
 * @typeParam TCustomProps - Type of the {@link ComponentLabelStyleOptions.propsProvider} return object.
 *
 * @see {@link usePropsProvider}
 */
export class HtmlComponentLabelStyle<
  TTag = unknown,
  TCustomProps extends object = {},
> extends BaseClass(ILabelStyle) {
  private readonly _renderer: ILabelStyleRenderer
  /**
   * The React component rendered for each label.
   * @remarks
   * It receives the label, zoom, and tag,
   * together with any additional props returned by {@link ComponentLabelStyleOptions.propsProvider}.
   */
  readonly component: ComponentType<LabelComponentProps<TTag, TCustomProps>>
  /**
   * Supplies additional props to {@link component}.
   */
  readonly propsProvider?: PropsProvider<TCustomProps>
  /**
   * The preferred label size reported to yFiles.
   *
   * @remarks
   * Defaults to `(100, 50)` when omitted from the
   * constructor options.
   */
  readonly size: Size

  constructor(options: ComponentLabelStyleOptions<TTag, TCustomProps>) {
    super()
    this.component = options.component
    this.propsProvider = options.propsProvider
    this.size = Size.from(options.size ?? [100, 50])
    this._renderer = new ComponentLabelStyleRenderer('html')
  }

  clone(): this {
    return Object.assign(Object.create(Object.getPrototypeOf(this)), this)
  }

  get renderer(): ILabelStyleRenderer {
    return this._renderer
  }
}
