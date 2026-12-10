import { type ComponentType, type MouseEvent } from 'react'
import { Avatar, Card, CardContent, Chip, IconButton, Stack, Typography } from '@mui/material'
import { createTheme, type Theme, ThemeProvider } from '@mui/material/styles'
import { type INode } from '@yfiles/yfiles'
import { type NodeComponentProps } from '@yfiles/react-integration'

export type OrgChartPerson = {
  id: string
  name: string
  role: string
  team: string
  location: string
  status: string
  initials: string
  color: string
}

export type OrgChartColorMode = 'light' | 'dark'

const orgChartThemes = {
  light: createTheme({
    palette: {
      mode: 'light',
      primary: { main: '#2878a8' },
      secondary: { main: '#c45a92' },
    },
  }),
  dark: createTheme({
    palette: {
      mode: 'dark',
      primary: { main: '#7dc5ed' },
      secondary: { main: '#f4a6cf' },
      background: { default: '#101a24', paper: '#192836' },
    },
  }),
}

export function getOrgChartTheme(colorMode: OrgChartColorMode): Theme {
  return orgChartThemes[colorMode]
}

export type OrgChartStyleState = {
  selectedNodes: INode[] | null
  spotlightNode: INode | null
  onSpotlight: (node: INode) => void
  colorMode: OrgChartColorMode
}

type OrgChartNodeProps = NodeComponentProps<OrgChartPerson, OrgChartStyleState>

function stopGraphEvent(event: MouseEvent): void {
  event.stopPropagation()
}

export const renderMuiOrgChartNode: ComponentType<OrgChartNodeProps> = ({
  node,
  tag,
  selectedNodes,
  spotlightNode,
  onSpotlight,
  colorMode,
}) => {
  const selected = selectedNodes?.includes(node)
  const spotlighted = spotlightNode === node
  const theme = getOrgChartTheme(colorMode)
  return (
    <ThemeProvider theme={theme}>
      <Card
        elevation={selected || spotlighted ? 8 : 2}
        sx={{
          width: '100%',
          height: '100%',
          overflow: 'visible',
          border: '2px solid',
          borderColor: spotlighted ? 'secondary.main' : selected ? 'primary.main' : 'transparent',
          borderRadius: 2.5,
          transition: 'border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease',
          transform: spotlighted ? 'translateY(-3px)' : undefined,
        }}
      >
        <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
          <Stack direction="row" spacing={1.2} sx={{ alignItems: 'center' }}>
            <Avatar
              sx={{
                width: 38,
                height: 38,
                bgcolor: tag.color,
                color: '#16324f',
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              {tag.initials}
            </Avatar>
            <Stack sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 800 }}>
                {tag.name}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {tag.role}
              </Typography>
            </Stack>
            <IconButton
              size="small"
              aria-label={
                spotlighted ? `Remove spotlight from ${tag.name}` : `Spotlight ${tag.name}`
              }
              onPointerDown={stopGraphEvent}
              onClick={(event) => {
                stopGraphEvent(event)
                onSpotlight(node)
              }}
              sx={{ color: spotlighted ? 'secondary.main' : 'text.secondary' }}
            >
              <span aria-hidden="true">✦</span>
            </IconButton>
          </Stack>
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mt: 1.3 }}>
            <Chip
              label={tag.team}
              size="small"
              color={selected ? 'primary' : 'default'}
              sx={{ maxWidth: 125 }}
            />
            <Typography variant="caption" color="text.secondary" noWrap>
              {tag.location}
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </ThemeProvider>
  )
}

export const renderSvgOrgChartNode: ComponentType<OrgChartNodeProps> = ({
  node,
  tag,
  selectedNodes,
  spotlightNode,
  colorMode,
}) => {
  const selected = selectedNodes?.includes(node)
  const spotlighted = spotlightNode === node
  const darkMode = colorMode === 'dark'
  const foreground = darkMode ? '#f2f6fa' : '#16324f'
  const secondary = darkMode ? '#b8d6e5' : '#557087'

  return (
    <g>
      <rect
        width="220"
        height="108"
        rx="12"
        fill={darkMode ? '#192836' : '#ffffff'}
        stroke={spotlighted ? '#f4a6cf' : selected ? '#2878a8' : darkMode ? '#395367' : '#d5e1e8'}
        strokeWidth={spotlighted || selected ? 4 : 2}
      />
      <circle cx="34" cy="34" r="20" fill={tag.color} />
      <text
        x="34"
        y="38"
        textAnchor="middle"
        fill="#16324f"
        fontFamily="Inter, sans-serif"
        fontSize="11"
        fontWeight="800"
      >
        {tag.initials}
      </text>
      <text
        x="62"
        y="30"
        fill={foreground}
        fontFamily="Inter, sans-serif"
        fontSize="13"
        fontWeight="700"
      >
        {tag.name}
      </text>
      <text x="62" y="49" fill={secondary} fontFamily="Inter, sans-serif" fontSize="10">
        {tag.role}
      </text>
      <rect x="14" y="70" width="92" height="24" rx="12" fill={darkMode ? '#29465a' : '#edf3f7'} />
      <text
        x="60"
        y="86"
        textAnchor="middle"
        fill={foreground}
        fontFamily="Inter, sans-serif"
        fontSize="9"
        fontWeight="700"
      >
        {tag.team}
      </text>
      <text x="118" y="86" fill={secondary} fontFamily="Inter, sans-serif" fontSize="10">
        {tag.location}
      </text>
    </g>
  )
}
