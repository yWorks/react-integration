import { createRoot } from 'react-dom/client'
import '../../../examples/src/license.ts'
import App from './App.tsx'
import ContextMenuScenario from './context-menu-scenario.tsx'
import LifecycleScenario from './lifecycle-scenario.tsx'
import LabelStyleScenario from './label-style-scenario.tsx'
import NodeStyleScenario from './node-style-scenario.tsx'
import OverviewScenario from './overview-scenario.tsx'
import PropsScenario from './props-scenario.tsx'
import SvgTextScenario from './svg-text-scenario.tsx'
import TooltipScenario from './tooltip-scenario.tsx'
import './app.css'

const scenario = new URLSearchParams(location.search).get('scenario')
createRoot(document.getElementById('root')!).render(
  scenario === 'overview' ? (
    <OverviewScenario />
  ) : scenario === 'lifecycle' ? (
    <LifecycleScenario />
  ) : scenario === 'context-menu' ? (
    <ContextMenuScenario />
  ) : scenario === 'tooltip' ? (
    <TooltipScenario />
  ) : scenario === 'props' ? (
    <PropsScenario />
  ) : scenario === 'node-style' ? (
    <NodeStyleScenario />
  ) : scenario === 'label-style' ? (
    <LabelStyleScenario />
  ) : scenario === 'svg-text' ? (
    <SvgTextScenario />
  ) : (
    <App />
  ),
)
