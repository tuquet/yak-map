import type { Node } from 'vis-network'
import poisitions from './yak-map-pos.json'

export interface Connection {
  name: string
  label?: string
}

export interface ProjectNode extends Partial<Node> {
  name: string
  display?: string
  link: string
  color?: string
  dashed?: boolean
  faded?: boolean
  from?: (string | Connection)[]
  deps?: string[]
  animateStop?: boolean
}

const colors = {
  cli: '#3b82f6',
  browser: '#f97316',
  data: '#10b981',
  shell: '#06b6d4',
  ui: '#ec4899',
  tauri: '#6366f1',
  vscode: '#0ea5e9',
  ai: '#8b5cf6',
  infra: '#f59e0b',
}

export const primary: ProjectNode[] = [
  {
    name: 'operon-system/operon',
    display: 'operon / opn Daemon (:8765)',
    link: 'https://github.com/operon-system/operon',
    color: colors.cli,
    x: 0,
    y: 0,
  },
  {
    name: 'crates/cli/db',
    display: 'SQLite WAL & AES-GCM Secrets',
    link: 'https://github.com/operon-system/operon/tree/main/crates/cli/src/infrastructure/db',
    color: colors.data,
    from: [{ name: 'operon-system/operon', label: 'Local Storage' }],
  },
  {
    name: 'crates/browser',
    display: 'crates/browser (Chromium & CDP)',
    link: 'https://github.com/operon-system/operon/tree/main/crates/browser',
    color: colors.browser,
    from: [{ name: 'operon-system/operon', label: 'Orchestrates Sessions' }],
  },
  {
    name: 'proxy-forwarder',
    display: 'Proxy Forwarder & Fingerprint',
    link: 'https://github.com/operon-system/operon/blob/main/crates/browser/src/proxy_forwarder.rs',
    color: colors.browser,
    from: [{ name: 'crates/browser', label: 'SOCKS5 / HTTP Bridge' }],
  },
  {
    name: 'chromium-runtime',
    display: 'Stealth Chromium & Profiles',
    link: 'https://github.com/operon-system/operon/tree/main/crates/browser/src/resolver',
    color: colors.browser,
    from: [{ name: 'crates/browser', label: 'Isolated Sandbox' }],
    deps: ['crates/cli/db'],
  },
  {
    name: 'process-pty',
    display: 'ProcessEngine & PTY Terminal',
    link: 'https://github.com/operon-system/operon/blob/main/crates/cli/src/core/process/mod.rs',
    color: colors.ai,
    from: [{ name: 'operon-system/operon', label: 'Stdout / WS PTY' }],
  },
  {
    name: 'mcp-server',
    display: 'MCP Server (opn mcp)',
    link: 'https://github.com/operon-system/operon/tree/main/crates/cli/src/commands/mcp',
    color: colors.ai,
    from: [{ name: 'operon-system/operon', label: 'Stdio Tool Bridge' }],
    deps: ['crates/browser'],
  },
  {
    name: 'tuquet/skills-pack',
    display: 'tuquet/skills-pack (Agent Skills)',
    link: 'https://github.com/tuquet/skills-pack',
    color: colors.ai,
    dashed: true,
    from: [{ name: 'mcp-server', label: 'Tool Workflows' }],
  },
  {
    name: 'ci-docs',
    display: 'Specs, Glossary & Local CI',
    link: 'https://github.com/operon-system/operon/tree/main/docs',
    color: colors.infra,
    dashed: true,
    from: [{ name: 'operon-system/operon', label: 'Contracts & Gates' }],
  },
  {
    name: '@operon/sdk',
    display: '@operon/sdk (OpenAPI + SSE)',
    link: 'https://github.com/operon-system/console/tree/main/packages/sdk',
    color: colors.shell,
    from: [{ name: 'operon-system/operon', label: 'REST + Bearer SSE' }],
  },
  {
    name: '@operon/kernel',
    display: '@operon/kernel (Bridge & Heartbeat)',
    link: 'https://github.com/operon-system/console/tree/main/packages/kernel',
    color: colors.shell,
    from: [{ name: '@operon/sdk', label: 'Daemon Client & Events' }],
    deps: ['operon-system/operon'],
  },
  {
    name: '@operon-core/shadcn-ui',
    display: '@core/ui-kit (Shadcn, Form & Popup)',
    link: 'https://github.com/operon-system/console/tree/main/packages/@core/ui-kit',
    color: colors.ui,
    from: [{ name: '@operon/kernel', label: 'Custom Primitives' }],
  },
  {
    name: '@operon/common-ui',
    display: '@operon/common-ui (VxeTable & Portals)',
    link: 'https://github.com/operon-system/console/tree/main/packages/effects/common-ui',
    color: colors.ui,
    from: [{ name: '@operon-core/shadcn-ui', label: 'Custom VxeGrid & Sheet' }],
    deps: ['@operon/kernel'],
  },
  {
    name: '@operon/layouts',
    display: '@operon/layouts (VS Code Workbench)',
    link: 'https://github.com/operon-system/console/tree/main/packages/effects/layouts',
    color: colors.ui,
    from: [{ name: '@operon/common-ui', label: 'Notifs & Sidebars' }],
  },
  {
    name: 'operon-system/console',
    display: 'Console Host Shell (apps/shell)',
    link: 'https://github.com/operon-system/console',
    color: colors.shell,
    from: [
      { name: '@operon/kernel', label: 'Mounts Micro-Apps' },
      { name: '@operon/layouts', label: 'Workbench Shell' },
    ],
    deps: ['@operon/sdk'],
  },
  {
    name: 'tauri-desktop',
    display: 'Tauri v2 Desktop App',
    link: 'https://github.com/operon-system/console/tree/main/apps/shell/src-tauri',
    color: colors.tauri,
    from: [{ name: 'operon-system/console', label: 'Native Window & IPC' }],
    deps: ['operon-system/operon'],
  },
  {
    name: 'extensions/vscode',
    display: 'extensions/vscode (operon-vscode)',
    link: 'https://github.com/operon-system/operon/tree/main/extensions/vscode',
    color: colors.vscode,
    from: [{ name: '@operon/sdk', label: 'VS Code SSE & REST' }],
    deps: ['mcp-server', 'operon-system/console'],
  },
  {
    name: 'apps/browsers',
    display: 'apps/browsers (Profiles & Proxies)',
    link: 'https://github.com/operon-system/console/tree/main/apps/browsers',
    color: colors.browser,
    from: [{ name: 'operon-system/console', label: 'Micro-App' }],
    deps: ['@operon/common-ui', 'crates/browser'],
  },
  {
    name: 'apps/tasks',
    display: 'apps/tasks (Tasks & Jobs)',
    link: 'https://github.com/operon-system/console/tree/main/apps/tasks',
    color: colors.data,
    from: [{ name: 'operon-system/console', label: 'Micro-App' }],
    deps: ['@operon/common-ui'],
  },
  {
    name: 'apps/actions',
    display: 'apps/actions (Workflows & CI Logs)',
    link: 'https://github.com/operon-system/console/tree/main/apps/actions',
    color: colors.infra,
    from: [{ name: 'operon-system/console', label: 'Micro-App' }],
    deps: ['process-pty'],
  },
  {
    name: 'apps/chat',
    display: 'apps/chat (Local AI & MCP)',
    link: 'https://github.com/operon-system/console/tree/main/apps/chat',
    color: colors.ai,
    from: [{ name: 'operon-system/console', label: 'Micro-App' }],
    deps: ['mcp-server'],
  },
  {
    name: 'apps/workspaces',
    display: 'apps/workspaces (Scope & Isolation)',
    link: 'https://github.com/operon-system/console/tree/main/apps/workspaces',
    color: colors.data,
    from: [{ name: 'operon-system/console', label: 'Micro-App' }],
    deps: ['crates/cli/db'],
  },
  {
    name: 'apps/secrets',
    display: 'apps/secrets & access-tokens',
    link: 'https://github.com/operon-system/console/tree/main/apps/secrets',
    color: colors.data,
    from: [{ name: 'operon-system/console', label: 'Vault & API Tokens' }],
    deps: ['crates/cli/db'],
  },
  {
    name: 'apps/system',
    display: 'apps/system (Health, Metrics & Logs)',
    link: 'https://github.com/operon-system/console/tree/main/apps/system',
    color: colors.cli,
    from: [{ name: 'operon-system/console', label: 'Telemetry & Ops' }],
    deps: ['operon-system/operon'],
  },
]

export const secondary: ProjectNode[] = [
  {
    name: '@operon/grid-view',
    display: '@operon/grid-view (Window Matrix)',
    link: 'https://github.com/operon-system/console/tree/main/packages/effects/grid-view',
    color: colors.ui,
    from: [{ name: '@operon-core/shadcn-ui', label: 'Grid Layout Preview' }],
    deps: ['apps/browsers'],
  },
  {
    name: '@operon/stores',
    display: '@operon/stores & @operon/hooks',
    link: 'https://github.com/operon-system/console/tree/main/packages/stores',
    color: colors.shell,
    from: [{ name: '@operon/kernel', label: 'Pinia & Composables' }],
  },
  {
    name: '@operon/access',
    display: '@operon/access & @operon/preferences',
    link: 'https://github.com/operon-system/console/tree/main/packages/effects/access',
    color: colors.shell,
    from: [{ name: 'operon-system/console', label: 'Guards & Theme Config' }],
  },
  {
    name: '@operon/base-kit',
    display: '@operon/utils, constants, types, styles',
    link: 'https://github.com/operon-system/console/tree/main/packages/utils',
    color: colors.shell,
    from: [{ name: '@operon/sdk', label: 'Shared JS Foundation' }],
  },
  {
    name: '@operon/locales',
    display: '@operon/locales & @operon/icons (i18n)',
    link: 'https://github.com/operon-system/console/tree/main/packages/locales',
    color: colors.ui,
    from: [{ name: '@operon/common-ui', label: 'en-US / vi-VN & SVGs' }],
  },
]

secondary.forEach((p) => {
  p.faded = false
})

export const all = [
  ...primary,
  ...secondary,
]

for (const [id, pos] of Object.entries(poisitions) as [string, { x: number, y: number }][]) {
  if (!pos)
    continue
  const project = all.find(p => p.name === id)
  if (project)
    Object.assign(project, pos)
}

export {
  poisitions,
}
