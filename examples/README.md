# yFiles React Integration Examples

A runnable collection of interactive React examples built with
[`@yfiles/react-integration`](https://www.npmjs.com/package/@yfiles/react-integration), a companion to [yFiles for HTML](https://www.yworks.com/products/yfiles-for-html).

The examples cover graph basics, data-driven graphs, editing, React overlays, custom visuals, org charts, and
import/export. The integration provides React components and hooks, while yFiles for HTML provides the diagramming
engine and graph, layout, and interaction APIs.

<img src="images/hero-image_yfiles-react-integration-examples.png" alt="Welcome yFiles React Integration Examples" width="1200" />

## Run locally

Clone the repository and switch to the `./examples` directory, if not already there:

```bash
cd examples
```

Install its dependencies:

```bash
npm install
```

Also install yFiles for HTML as a dependency using the `yfiles-dev-suite`:

```bash
npx -y yfiles-dev-suite install-yfiles
```

Then, start the local development server and follow the link to see the examples:

```bash
npm run dev
```

The examples app imports `@yfiles/react-integration/style.css` from its shared entry point. Keep this import when reusing an example in another application to apply the default `GraphView` sizing.

> The `yfiles-dev-suite` command above installs the yFiles for HTML package and sets the evaluation license.
> If you did not use that command and manually configured yFiles for HTML as dependency, remember to copy your license
> data into the `./examples/src/license.ts` file.
> You can read more about including the yFiles for HTML package and license data
> [here](https://docs.yworks.com/yfileshtml/dguide/_using_the_npm_package).

## Documentation

For the complete API reference and developer guide, see the
[yFiles React Integration documentation](https://docs.yfiles.com/react-integration/).

## Licensing

All owners of a valid software license for [yFiles for HTML](https://www.yfiles.com/the-yfiles-sdk/web/yfiles-for-html) are allowed to use these sources as the basis for their own yFiles for HTML powered applications.

Use of such programs is governed by the rights and conditions as set out in the [yFiles for HTML license agreement](https://www.yworks.com/products/yfiles-for-html/sla).

You can evaluate yFiles for 60 days free of charge on [my.yworks.com](https://my.yworks.com/).

For more information, see the [`LICENSE`](../core/LICENSE) file.
