import { defineNuxtPlugin } from '#app'

export const DEFAULT_BUGSINK_DSN = 'https://tuquet@tuquet-error-relay.tunyk-93.workers.dev/1'

const IGNORED_PATTERNS = [
  'ResizeObserver loop limit exceeded',
  'ResizeObserver loop completed with undelivered notifications',
  'Network request failed',
  'AbortError',
  'Failed to fetch dynamically imported module',
]

const capturedErrors = new WeakSet<object>()

interface ParsedDsn {
  dsn: string
  endpoint: string
}

function parseBugsinkDsn(dsn: string): ParsedDsn | null {
  try {
    const url = new URL(dsn)
    const publicKey = url.username
    const projectId = url.pathname.replace(/^\/+/, '')
    if (!publicKey || !projectId)
      return null
    const endpoint = `${url.protocol}//${url.host}/api/${projectId}/envelope/?sentry_version=7&sentry_key=${publicKey}&sentry_client=tuquet-bugsink/1.0.0`
    return { dsn, endpoint }
  }
  catch {
    return null
  }
}

function createEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
    return crypto.randomUUID().replace(/-/g, '')
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

function parseStackFrames(stack?: string) {
  if (!stack)
    return []
  return stack
    .split('\n')
    .slice(1, 25)
    .map((line) => {
      const trimmed = line.trim()
      if (!trimmed.startsWith('at '))
        return { filename: trimmed, function: '<anonymous>' }
      const rest = trimmed.slice(3).trim()
      const openIdx = rest.lastIndexOf(' (')
      const fnName = openIdx > 0 ? rest.slice(0, openIdx).trim() : '<anonymous>'
      const loc = openIdx > 0 && rest.endsWith(')') ? rest.slice(openIdx + 2, -1) : rest
      const colIdx = loc.lastIndexOf(':')
      const lineIdx = colIdx > 0 ? loc.lastIndexOf(':', colIdx - 1) : -1
      if (lineIdx <= 0 || colIdx <= lineIdx)
        return { filename: trimmed, function: '<anonymous>' }
      const filename = loc.slice(0, lineIdx)
      const lineno = Number(loc.slice(lineIdx + 1, colIdx))
      const colno = Number(loc.slice(colIdx + 1))
      if (!filename || Number.isNaN(lineno) || Number.isNaN(colno))
        return { filename: trimmed, function: '<anonymous>' }
      return {
        colno,
        filename,
        function: fnName || '<anonymous>',
        in_app: !filename.includes('node_modules'),
        lineno,
      }
    })
    .reverse()
}

function sendEnvelope(parsed: ParsedDsn, payload: Record<string, unknown>) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined')
    return
  const eventId = (payload.event_id as string) || createEventId()
  const header = JSON.stringify({
    dsn: parsed.dsn,
    event_id: eventId,
    sent_at: new Date().toISOString(),
  })
  const itemHeader = JSON.stringify({ type: 'event' })
  const body = `${header}\n${itemHeader}\n${JSON.stringify({ ...payload, event_id: eventId })}`

  fetch(parsed.endpoint, {
    body,
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    keepalive: true,
    method: 'POST',
    mode: 'cors',
  }).catch(() => {})
}

export function captureError(error: unknown, context?: Record<string, unknown>, dsn = DEFAULT_BUGSINK_DSN) {
  try {
    if (typeof window === 'undefined')
      return
    if (error && typeof error === 'object') {
      if (capturedErrors.has(error))
        return
      capturedErrors.add(error)
    }

    const parsed = parseBugsinkDsn(dsn)
    if (!parsed)
      return

    const errObj = error instanceof Error ? error : new Error(String(error))
    if (IGNORED_PATTERNS.some(p => errObj.message?.includes(p)))
      return

    sendEnvelope(parsed, {
      environment: import.meta.env.MODE || (import.meta.env.PROD ? 'production' : 'development'),
      event_id: createEventId(),
      exception: {
        values: [
          {
            stacktrace: { frames: parseStackFrames(errObj.stack) },
            type: errObj.name || 'Error',
            value: errObj.message || String(error),
          },
        ],
      },
      extra: context,
      level: 'error',
      platform: 'javascript',
      request: {
        headers: { 'User-Agent': navigator.userAgent },
        url: window.location.href,
      },
      tags: { app: 'tuquet-yak-map' },
      timestamp: Date.now() / 1000,
    })
  }
  catch {}
}

export default defineNuxtPlugin((nuxtApp) => {
  if (typeof window === 'undefined')
    return

  nuxtApp.hook('vue:error', (error, instance, info) => {
    captureError(error, { component: instance?.$options?.name, info, phase: 'nuxt_vue_error' })
  })

  nuxtApp.hook('app:error', (error) => {
    captureError(error, { phase: 'nuxt_app_error' })
  })

  window.addEventListener('error', (event) => {
    captureError(event.error || new Error(event.message), {
      colno: event.colno,
      filename: event.filename,
      lineno: event.lineno,
      phase: 'window_onerror',
    })
  })

  window.addEventListener('unhandledrejection', (event) => {
    captureError(event.reason || new Error('Unhandled Promise rejection'), {
      phase: 'unhandled_rejection',
    })
  })
})
