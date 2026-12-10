# yFiles React Integration

This npm workspace contains the `@yfiles/react-integration` reusable React integration for yFiles and its Vite demonstration app, `@yfiles/react-integration-examples`.

## Detailed Guidelines

### Package Boundaries & Workflow

#### `core/` (`@yfiles/react-integration`)

- The public entry point is `core/index.ts`.
- Implement reusable integration changes in `core/` and add or update colocated tests when behavior is observable.
- Update `examples/` only when needed to demonstrate or adapt to a changed public API.

#### `examples/` (`@yfiles/react-integration-examples`)

- Individual demos live in `examples/src/examples/`; reusable demo UI lives in `examples/src/components/`.
- For example tasks, make changes only in `examples/` and example-specific assets. Use the library through `@yfiles/react-integration`.
- Core tests do not need to run for example-only changes.

### TypeScript & React Conventions

- The project uses strict TypeScript, including `noUnusedLocals`, `noUnusedParameters`, and `erasableSyntaxOnly`.
- Give functions explicit return types.
- Use type-only imports where appropriate (for example, `import type { ... }`).
- Format changed files with `oxfmt` rather than hand-formatting around its output.

### Testing & Documentation

- Place internal tests for the public core APIs under `core/tests/`.
- Run the test suite with `npm run test:run`.
- Document public component and hook props when their behavior or lifecycle is not self-evident.
- Update the relevant example description when adding an example or changing what it demonstrates.
