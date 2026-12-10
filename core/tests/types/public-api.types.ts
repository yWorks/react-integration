import type { ComponentType, CSSProperties, ReactNode } from 'react'
import type {
  GraphComponent,
  GraphOverviewComponent,
  ILabel,
  IModelItem,
  INode,
} from '@yfiles/yfiles'
import type {
  ComponentLabelStyleOptions,
  ComponentNodeStyleOptions,
  ContextMenuProps,
  GraphOverviewProps,
  GraphViewProps,
  LabelComponentProps,
  NodeComponentProps,
  RenderContextMenuProps,
  RenderToolTipProps,
  PropsProvider,
  ToolTipProps,
  useGraphComponentReady,
} from '../../index.ts'
import { SvgComponentLabelStyle, SvgComponentNodeStyle } from '../../index.ts'

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? (<T>() => T extends B ? 1 : 2) extends <T>() => T extends A ? 1 : 2
      ? true
      : false
    : false
type Assert<T extends true> = T
type HasVisualType<T> = 'visualType' extends keyof T ? true : false

type NodeTag = { id: string }
type LabelTag = { text: string }
type SelectionState = { selected: boolean }
type NodeProps = NodeComponentProps<NodeTag, SelectionState>
type LabelProps = LabelComponentProps<LabelTag, SelectionState>
type SvgNodeOptions = ComponentNodeStyleOptions<NodeTag, SelectionState>
type HtmlNodeOptions = ComponentNodeStyleOptions<NodeTag, SelectionState>
type SvgLabelOptions = ComponentLabelStyleOptions<LabelTag, SelectionState>
type HtmlLabelOptions = Omit<ComponentLabelStyleOptions<LabelTag, SelectionState>, 'visualType'>

function TypedTooltip(_props: RenderToolTipProps): null {
  return null
}

function TypedMenu(_props: RenderContextMenuProps): null {
  return null
}

function TypedNode(_props: NodeProps): null {
  return null
}

function TypedLabel(_props: LabelProps): null {
  return null
}

function BuiltinNode(_props: NodeComponentProps<NodeTag>): null {
  return null
}

function BuiltinLabel(_props: LabelComponentProps<LabelTag>): null {
  return null
}

const tooltipProps: ToolTipProps<typeof TypedTooltip> = {
  content: TypedTooltip,
  contentProps: { tone: 'info' },
}
const contextMenuProps: ContextMenuProps<typeof TypedMenu> = {
  content: TypedMenu,
  contentProps: { density: 'compact' },
}
const svgNodeOptions: SvgNodeOptions = {
  component: TypedNode,
  propsProvider: () => ({ selected: false }),
}
const htmlNodeOptions: HtmlNodeOptions = {
  component: TypedNode,
  propsProvider: () => ({ selected: false }),
}
const svgLabelOptions: SvgLabelOptions = {
  component: TypedLabel,
  propsProvider: () => ({ selected: false }),
}
const htmlLabelOptions: HtmlLabelOptions = {
  component: TypedLabel,
  propsProvider: () => ({ selected: false }),
}

const builtinNodeStyle = new SvgComponentNodeStyle<NodeTag>({ component: BuiltinNode })
const builtinLabelStyle = new SvgComponentLabelStyle<LabelTag>({ component: BuiltinLabel })

// @ts-expect-error The style only supplies the built-in node props without a provider.
new SvgComponentNodeStyle({ component: TypedNode })
// @ts-expect-error The style only supplies the built-in label props without a provider.
new SvgComponentLabelStyle({ component: TypedLabel })

const nodeStyle = new SvgComponentNodeStyle({
  component: TypedNode,
  propsProvider: (): SelectionState => ({ selected: false }),
})
const labelStyle = new SvgComponentLabelStyle({
  component: TypedLabel,
  propsProvider: (): SelectionState => ({ selected: false }),
})

export type PublicApiAssertions = [
  Assert<Equal<typeof tooltipProps.contentProps, Record<string, unknown> | undefined>>,
  Assert<Equal<typeof contextMenuProps.contentProps, Record<string, unknown> | undefined>>,
  Assert<Equal<RenderToolTipProps['item'], IModelItem | null>>,
  Assert<Equal<RenderContextMenuProps['item'], IModelItem | null>>,
  Assert<Equal<NonNullable<GraphViewProps['onInit']>, (graphComponent: GraphComponent) => void>>,
  Assert<
    Equal<
      NonNullable<GraphOverviewProps['onInit']>,
      (graphOverviewComponent: GraphOverviewComponent) => void
    >
  >,
  Assert<
    Equal<
      Parameters<typeof useGraphComponentReady>[0],
      (graphComponent: GraphComponent) => void | (() => void)
    >
  >,
  Assert<Equal<GraphViewProps['style'], CSSProperties | undefined>>,
  Assert<Equal<GraphViewProps['children'], ReactNode>>,
  Assert<Equal<PropsProvider<SelectionState>, () => SelectionState>>,
  Assert<Equal<NodeProps['node'], INode>>,
  Assert<Equal<NodeProps['zoom'], number>>,
  Assert<Equal<NodeProps['tag'], NodeTag>>,
  Assert<Equal<NodeProps['selected'], boolean>>,
  Assert<Equal<LabelProps['label'], ILabel>>,
  Assert<Equal<LabelProps['zoom'], number>>,
  Assert<Equal<LabelProps['tag'], LabelTag>>,
  Assert<Equal<LabelProps['selected'], boolean>>,
  Assert<Equal<typeof svgNodeOptions.component, ComponentType<NodeProps>>>,
  Assert<Equal<typeof htmlNodeOptions.component, ComponentType<NodeProps>>>,
  Assert<Equal<typeof svgLabelOptions.component, ComponentType<LabelProps>>>,
  Assert<Equal<typeof htmlLabelOptions.component, ComponentType<LabelProps>>>,
  Assert<Equal<HasVisualType<SvgNodeOptions>, false>>,
  Assert<Equal<HasVisualType<HtmlNodeOptions>, false>>,
  Assert<Equal<HasVisualType<SvgLabelOptions>, false>>,
  Assert<Equal<HasVisualType<HtmlLabelOptions>, false>>,
  Assert<Equal<typeof nodeStyle.propsProvider, PropsProvider<SelectionState> | undefined>>,
  Assert<Equal<typeof labelStyle.propsProvider, PropsProvider<SelectionState> | undefined>>,
  Assert<Equal<typeof nodeStyle.component, ComponentType<NodeProps>>>,
  Assert<Equal<typeof labelStyle.component, ComponentType<LabelProps>>>,
]
