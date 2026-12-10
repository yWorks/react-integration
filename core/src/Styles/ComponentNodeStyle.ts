import {
  BaseClass,
  type Constructor,
  GeneralPath,
  HtmlVisual,
  IBoundsProvider,
  type ICanvasContext,
  IHitTestable,
  type IInputModeContext,
  ILassoTestable,
  ILookup,
  IMarqueeTestable,
  type INode,
  INodeStyle,
  INodeStyleRenderer,
  type IRenderContext,
  IShapeGeometry,
  IVisibilityTestable,
  IVisualCreator,
  Point,
  Rect,
  SvgVisual,
  type TaggedHtmlVisual,
  type TaggedSvgVisual,
  type Visual,
} from '@yfiles/yfiles'
import { type ComponentType, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { type PropsProvider } from './PropsProvider.ts'

/**
 * Built-in props provided to the React component rendered by {@link SvgComponentNodeStyle} or
 * {@link HtmlComponentNodeStyle}.
 *
 * @remarks
 * Additionally, when using {@link ComponentNodeStyleOptions.propsProvider}, the style will provide
 * the spread return value object to the React component.
 *
 * @typeParam TTag - Type of the node's tag.
 * @typeParam TCustomProps - Type of the {@link ComponentNodeStyleOptions.propsProvider} return object.
 */
export type NodeComponentProps<TTag = unknown, TCustomProps extends object = {}> = {
  /** The node instance for which the style is rendered. */
  node: INode
  /** The current zoom of the {@link @yfiles/yfiles.GraphComponent}. */
  zoom: number
  /** The node's tag object. */
  tag: TTag
} & TCustomProps

type Cache<TTag = unknown, TCustomProps extends object = {}> = {
  root: Root
  props: NodeComponentProps<TTag, TCustomProps>
}

type HtmlNodeVisual = TaggedHtmlVisual<HTMLDivElement, Cache>
type SvgNodeVisual = TaggedSvgVisual<SVGGElement, Cache>
type ComponentNodeStyleVisual = HtmlNodeVisual | SvgNodeVisual
type ComponentNodeStyle = HtmlComponentNodeStyle | SvgComponentNodeStyle

function unmountReact(
  _context: IRenderContext,
  removedVisual: Visual,
  dispose: boolean,
): Visual | null {
  if (!dispose) {
    return removedVisual
  }
  const visual = removedVisual as ComponentNodeStyleVisual
  setTimeout(() => visual.tag.root.unmount(), 0)
  return null
}

/**
 * Configuration options for {@link SvgComponentNodeStyle} and {@link HtmlComponentNodeStyle}.
 *
 * @typeParam TTag - Type of the node's tag.
 * @typeParam TCustomProps - Additional props supplied to the React component.
 */
export type ComponentNodeStyleOptions<TTag = unknown, TCustomProps extends object = {}> = {
  /**
   * The component that renders the node.
   *
   * @remarks
   * It receives `node`, `zoom`, and
   * `tag` props, as well as the additional props returned by `propsProvider`.
   * In SVG mode, it must render SVG content in node-local coordinates. Each node visual is mounted
   * in its own React root.
   */
  component: ComponentType<NodeComponentProps<TTag, TCustomProps>>
} & (Exclude<keyof TCustomProps, 'node' | 'zoom' | 'tag'> extends never
  ? {
      /**
       * Optional provider supplying additional props to the React {@link ComponentNodeStyleOptions.component}.
       */
      propsProvider?: PropsProvider<TCustomProps>
    }
  : {
      /**
       * Provider supplying additional props to the React {@link ComponentNodeStyleOptions.component}.
       */
      propsProvider: PropsProvider<TCustomProps>
    })

/**
 * Base renderer of the {@link SvgComponentNodeStyle} and {@link HtmlComponentNodeStyle}
 * that renders React component for yFiles nodes.
 */
class ComponentNodeStyleRenderer<
  TTag = unknown,
  TCustomProps extends object = {},
> extends BaseClass(
  INodeStyleRenderer,
  IBoundsProvider,
  ILookup,
  IHitTestable,
  ILassoTestable,
  IMarqueeTestable,
  IShapeGeometry,
  IVisibilityTestable,
  IVisualCreator,
) {
  private readonly visualType: 'html' | 'svg'
  private node!: INode
  private style!: ComponentNodeStyle

  constructor(visualType: 'html' | 'svg') {
    super()
    this.visualType = visualType
  }

  private createProps(context: IRenderContext): NodeComponentProps<TTag, TCustomProps> {
    return {
      node: this.node,
      zoom: context.zoom,
      tag: this.node.tag,
      ...(this.style.propsProvider?.() as object | undefined),
    } as NodeComponentProps<TTag, TCustomProps>
  }

  private configure(node: INode, style: ComponentNodeStyle): void {
    this.node = node
    this.style = style
  }

  createVisual(context: IRenderContext): ComponentNodeStyleVisual {
    const props = this.createProps(context)
    const element = createElement(this.style.component, props)

    if (this.visualType === 'html') {
      const div = document.createElement('div')
      const root = createRoot(div)
      root.render(element)
      const cache = { props, root } satisfies Cache
      const visual = HtmlVisual.from(div, cache)
      HtmlVisual.setLayout(visual.element, this.node.layout)
      context.setDisposeCallback(visual, unmountReact)
      return visual
    }

    const gElement = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    const root = createRoot(gElement)
    root.render(element)
    const cache = { props, root } satisfies Cache
    const visual = SvgVisual.from(gElement, cache)
    context.setDisposeCallback(visual, unmountReact)
    SvgVisual.setTranslate(gElement, this.node.layout.x, this.node.layout.y)
    return visual
  }

  updateVisual(
    context: IRenderContext,
    oldVisual: ComponentNodeStyleVisual,
  ): ComponentNodeStyleVisual {
    const newProps = this.createProps(context)
    const cache = oldVisual.tag
    const oldProps = cache.props
    const oldPropsRecord = oldProps as Record<string, unknown>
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
      HtmlVisual.setLayout((oldVisual as HtmlNodeVisual).element, this.node.layout)
    } else {
      SvgVisual.setTranslate(
        (oldVisual as SvgNodeVisual).svgElement,
        this.node.layout.x,
        this.node.layout.y,
      )
    }
    return oldVisual
  }

  getBounds(_context: ICanvasContext): Rect {
    return this.node.layout.toRect()
  }

  getBoundsProvider(node: INode, style: ComponentNodeStyle): IBoundsProvider {
    this.configure(node, style)
    return this
  }

  getContext(node: INode, style: ComponentNodeStyle): ILookup {
    this.configure(node, style)
    return this
  }

  getHitTestable(node: INode, style: ComponentNodeStyle): IHitTestable {
    this.configure(node, style)
    return this
  }

  getIntersection(inner: Point, outer: Point): Point | null {
    const intersection = this.getOutline().findLineIntersection(outer, inner)
    if (intersection < Number.POSITIVE_INFINITY) {
      return Point.from({
        x: outer.x + intersection * (inner.x - outer.x),
        y: outer.y + intersection * (inner.y - outer.y),
      })
    }
    return null
  }

  getLassoTestable(node: INode, style: ComponentNodeStyle): ILassoTestable {
    this.configure(node, style)
    return this
  }

  getMarqueeTestable(node: INode, style: ComponentNodeStyle): IMarqueeTestable {
    this.configure(node, style)
    return this
  }

  getOutline(): GeneralPath {
    const path = new GeneralPath(4)
    path.appendRectangle(this.node.layout, false)
    return path
  }

  getShapeGeometry(node: INode, style: ComponentNodeStyle): IShapeGeometry {
    this.configure(node, style)
    return this
  }

  getVisibilityTestable(node: INode, style: ComponentNodeStyle): IVisibilityTestable {
    this.configure(node, style)
    return this
  }

  getVisualCreator(node: INode, style: ComponentNodeStyle): IVisualCreator {
    this.configure(node, style)
    return this
  }

  isHit(context: IInputModeContext, location: Point): boolean {
    return this.getOutline().areaOrPathContains(location, context.hitTestRadius)
  }

  isInBox(context: IInputModeContext, rectangle: Rect): boolean {
    return rectangle.intersects(this.getBounds(context))
  }

  isInPath(context: IInputModeContext, lassoPath: GeneralPath): boolean {
    return lassoPath.areaIntersects(this.getOutline(), context.hitTestRadius)
  }

  isInside(location: Point): boolean {
    return this.getOutline().areaContains(location)
  }

  isVisible(_context: ICanvasContext, rectangle: Rect): boolean {
    return rectangle.intersects(Rect.from(this.node.layout))
  }

  lookup<T>(_type: Constructor<T>): T | null {
    return null
  }
}

/**
 * An {@link @yfiles/yfiles.INodeStyle} implementation that renders its React component inside an SVG `<g>`.
 *
 * @remarks
 * It is recommended to use this style when the node should display more than plain text
 * with a shape as background, or with only an icon (for example, rich interactive
 * widgets, complex structured content, or custom React components). Otherwise, the built-in
 * yFiles {@link @yfiles/yfiles.ShapeNodeStyle}, {@link @yfiles/yfiles.IconNodeStyle}, etc. are the better, more performant choice.
 *
 * Each visual has its own React root and receives the node, zoom, tag, and any
 * {@link ComponentNodeStyleOptions.propsProvider | provided props}. The SVG group is translated to
 * the node's position; render geometry in node-local coordinates and use `node.layout.width` and
 * `node.layout.height` when sizing it. When yFiles updates a visual, the component is rendered again
 * only if its shallow props snapshot changes; it is unmounted when the visual is disposed.
 *
 * ### Visual Type and Graph Export
 * - Choose this style when you want the component rendered as SVG; its visual can also be included
 *   in graph exports using yFiles' {@link @yfiles/yfiles.SvgExport}. Use {@link HtmlComponentNodeStyle}
 *   for HTML content and controls that need browser layout.
 * - When placing multiline or wrapped text in an SVG template, use {@link SvgText}.
 *
 * @example
 * ```tsx
 * import {
 *   SvgComponentNodeStyle,
 *   type NodeComponentProps,
 *   SvgText,
 * } from '@yfiles/react-integration'
 *
 * type NodeTag = { text: string }
 *
 * function NodeComponent({ tag }: NodeComponentProps<NodeTag>) {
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
 * const nodeStyle = new SvgComponentNodeStyle({ component: NodeComponent })
 * // Set each node's dimensions in its layout when creating it.
 * ```
 * Use {@link SvgComponentNodeStyle} or {@link HtmlComponentNodeStyle} to select the
 * container from the style's name.
 *
 * @typeParam TTag - Type of the node's tag.
 * @typeParam TCustomProps - Additional props supplied to the React component.
 *
 * @see {@link SvgText}
 * @see {@link usePropsProvider}
 */
export class SvgComponentNodeStyle<
  TTag = unknown,
  TCustomProps extends object = {},
> extends BaseClass(INodeStyle) {
  private readonly _renderer: INodeStyleRenderer
  /**
   * The React component rendered for each node.
   *
   * @remarks
   * It receives the node, zoom, and tag,
   * together with any additional props returned by {@link ComponentNodeStyleOptions.propsProvider}.
   * Render SVG content in node-local coordinates.
   */
  readonly component: ComponentType<NodeComponentProps<TTag, TCustomProps>>
  /**
   * Supplies additional props to {@link component}.
   */
  readonly propsProvider?: PropsProvider<TCustomProps>

  constructor(options: ComponentNodeStyleOptions<TTag, TCustomProps>) {
    super()
    this.component = options.component
    this.propsProvider = options.propsProvider
    this._renderer = new ComponentNodeStyleRenderer('svg')
  }

  clone(): this {
    return Object.assign(Object.create(Object.getPrototypeOf(this)), this)
  }

  get renderer(): INodeStyleRenderer {
    return this._renderer
  }
}

/**
 * An {@link @yfiles/yfiles.INodeStyle} implementation that renders its React component inside an HTML `<div>`.
 *
 * @remarks
 * It is recommended to use this style when the node should display more than plain text
 * with a shape as background, or with only an icon (for example, rich interactive
 * widgets, complex structured content, or custom React components). Otherwise, the built-in
 * yFiles {@link @yfiles/yfiles.ShapeNodeStyle}, {@link @yfiles/yfiles.IconNodeStyle}, etc. are the better, more performant choice.
 *
 * Each visual has its own React root and receives the node, zoom, tag, and any
 * {@link ComponentNodeStyleOptions.propsProvider | provided props}. The HTML container is positioned
 * and sized to match the node's layout. The component is updated when the visual's shallow props
 * snapshot changes and unmounted when yFiles disposes the visual. HTML visuals use browser layout
 * and may require yFiles HTML visual rasterization for export; use {@link SvgComponentNodeStyle} when
 * SVG rendering is a better fit for the content. Its visual can also be included in vector graph
 * exports using yFiles' {@link @yfiles/yfiles.SvgExport}.
 *
 * @example
 * ```tsx
 * import {
 *   HtmlComponentNodeStyle,
 *   type NodeComponentProps,
 * } from '@yfiles/react-integration'
 *
 * type NodeTag = { text: string }
 *
 * function NodeComponent({ tag }: NodeComponentProps<NodeTag>) {
 *   return (
 *     <div>
 *       <i className="icon"/>
 *       <span>{tag.text}</span>
 *     </div>
 *   )
 * }
 *
 * const nodeStyle = new HtmlComponentNodeStyle({ component: NodeComponent })
 * // Set each node's dimensions in its layout when creating it.
 * ```
 * Use {@link SvgComponentNodeStyle} or {@link HtmlComponentNodeStyle} to select the
 * container from the style's name.
 *
 * @typeParam TTag - Type of the node's tag.
 * @typeParam TCustomProps - Additional props supplied to the React component.
 *
 * @see {@link SvgComponentNodeStyle}
 * @see {@link usePropsProvider}
 */
export class HtmlComponentNodeStyle<
  TTag = unknown,
  TCustomProps extends object = {},
> extends BaseClass(INodeStyle) {
  private readonly _renderer: INodeStyleRenderer
  /**
   * The React component rendered for each node.
   *
   * @remarks
   * It receives the node, zoom, and tag,
   * together with any additional props returned by {@link ComponentNodeStyleOptions.propsProvider}.
   */
  readonly component: ComponentType<NodeComponentProps<TTag, TCustomProps>>
  /**
   * Supplies additional props to {@link component}.
   */
  readonly propsProvider?: PropsProvider<TCustomProps>

  constructor(options: ComponentNodeStyleOptions<TTag, TCustomProps>) {
    super()
    this.component = options.component
    this.propsProvider = options.propsProvider
    this._renderer = new ComponentNodeStyleRenderer('html')
  }

  clone(): this {
    return Object.assign(Object.create(Object.getPrototypeOf(this)), this)
  }

  get renderer(): INodeStyleRenderer {
    return this._renderer
  }
}
