# @yfiles/react-integration

[![npm version](https://img.shields.io/npm/v/%40yfiles%2Freact-integration)](https://www.npmjs.com/package/@yfiles/react-integration)

<img src="https://raw.githubusercontent.com/yWorks/react-integration/master/core/images/hero-image_yfiles-react-integration.png" alt="Welcome yFiles React Integration" max-width="100%" />

**@yfiles/react-integration** provides idiomatic React components and hooks for integrating [yFiles for HTML](https://www.yworks.com/products/yfiles-for-html) into React applications.

- **Graph canvas and overview:** Embed graph views and interactive minimaps.
- **React node and label visuals:** Render graph nodes and labels with SVG or HTML React components.
- **Reactive visual updates:** Keep React-rendered visuals in sync with changing state.
- **Graph access and lifecycle hooks:** Share and access a graph component or respond to its attachment lifecycle.
- **Interactive overlays:** Add React-based tooltips and context menus.

The integration package complements rather than replaces the [yFiles](https://www.yworks.com/products/yfiles-for-html) library: graph models, editing interactions, automated layouts, and low-level diagram customization are powered by [yFiles](https://www.yworks.com/products/yfiles-for-html).

> Looking to visualize organization charts, supply chains, company ownership structures, or process mining data? Explore the existing, data-driven [yFiles React components](https://www.yworks.com/yfiles-react-components).

## Requirements

- yFiles for HTML 3.1 or later
- React 19 or later

## Getting yFiles and setting the license

If your project already depends on `@yfiles/yfiles`, skip this step. Otherwise, download yFiles for HTML using the `yfiles-dev-suite`:

```bash
npx -y yfiles-dev-suite install-yfiles
```

This installs the yFiles for HTML package and sets the evaluation license.

Install the React integration package:

```bash
npm install @yfiles/react-integration
```

If you did not use the `yfiles-dev-suite` command above, remember to set the yFiles license before creating any yFiles component. The license can be imported from the license file supplied with yFiles:

`src/license.ts`:

```ts
import { License } from '@yfiles/yfiles'
import licenseData from './license.json'

License.value = licenseData
```

## Quick start

```tsx
import { GraphView } from '@yfiles/react-integration'
import '@yfiles/react-integration/style.css'
import type { GraphComponent } from '@yfiles/yfiles'
import { useCallback } from 'react'
import './license'

export function App() {
  return <GraphViewContent />
}

function GraphViewContent() {
  const initialize = useCallback((graphComponent: GraphComponent) => {
    const graph = graphComponent.graph
    const node1 = graph.createNode({ layout: [0, 0, 100, 50] })
    const node2 = graph.createNode({ layout: [150, 100, 100, 50] })
    graph.createEdge(node1, node2)
    graphComponent.fitGraphBounds()
  }, [])

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <GraphView onInit={initialize} />
    </div>
  )
}
```

## Graph view sizing

`GraphView` fills its parent by default and has no minimum dimensions. The package however does not load component styles automatically. Import `@yfiles/react-integration/style.css` in your application to apply the default `GraphView` sizing.

## API overview

| API                                                  | Purpose                                                                           |
| ---------------------------------------------------- | --------------------------------------------------------------------------------- |
| `GraphView`                                          | Embeds a yFiles graph canvas and passes its `GraphComponent` to `onInit`.         |
| `GraphComponentProvider` / `useGraphComponent`       | Shares a single `GraphComponent` across sibling components via React context.     |
| `useGraphComponentReady`                             | Lifecycle hook executing a callback when a `GraphComponent` is attached/detached. |
| `GraphOverview`                                      | Displays an interactive minimap / overview component.                             |
| `ToolTip` / `ContextMenu`                            | Adds custom React overlays for graph item tooltips and context menus.             |
| `SvgComponentNodeStyle` / `HtmlComponentNodeStyle`   | Renders graph nodes using SVG (`<g>`) or HTML (`<div>`) React components.         |
| `SvgComponentLabelStyle` / `HtmlComponentLabelStyle` | Renders graph labels using SVG (`<g>`) or HTML (`<div>`) React components.        |
| `usePropsProvider`                                   | Supplies dynamic props to component styles and triggers visual updates.           |
| `SvgText`                                            | Renders multiline or word-wrapped text inside SVG-based visuals.                  |

## Resources

For the complete API reference and developer guide, see the [yFiles React Integration documentation](https://docs.yfiles.com/react-integration/).

For application examples, see the [yFiles React Integration examples](https://github.com/yWorks/react-integration/examples).

## AI-supported development

Build yFiles applications using the [yFiles MCP Server](https://docs.yworks.com/yfileshtml/dguide/yfiles-mcp-server/) with its `react` add-on alongside your preferred AI agent.

Use it to scaffold React projects with yFiles, implement specific features, and ask questions about both the yFiles API and its use with React.

The yFiles MCP server is queried via the `yfiles-dev-suite`. To include the React integration when querying the MCP server, register the matching suite addon with:

```bash
npx yfiles-dev-suite@latest set-mcp-addons react
```

## Licensing

All owners of a valid software license for [yFiles for HTML](https://www.yfiles.com/the-yfiles-sdk/web/yfiles-for-html) are allowed to use these sources as the
basis for their own yFiles for HTML powered applications.

Use of such programs is governed by the rights and conditions as set out in the [yFiles for HTML
license agreement](https://www.yworks.com/products/yfiles-for-html/sla).

You can evaluate yFiles for 60 days free of charge on [my.yworks.com](https://my.yworks.com/).

For more information, see the [`LICENSE`](./LICENSE) file.

## Learn more

Explore the possibilities of visualizing diagrams with
[yFiles](https://www.yworks.com/products/yfiles-for-html), the powerful and versatile diagramming
SDK. For further information about yFiles for HTML and our company, please visit
[yFiles.com](https://www.yfiles.com/).

For support or feedback, reach out to the [yWorks support team](https://www.yworks.com/support).

Happy diagramming!
