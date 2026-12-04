import { createFileRoute } from '@tanstack/react-router'
import { ClockIcon, RouteIcon, UserIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn, Skeleton, Tabs, TabsContent, TabsIndicator, TabsList, TabsTrigger } from 'ui'

import { UserCard } from '@/components/interfaces/Auth/Users/UserCard'
import { LogLevelDot } from '@/components/interfaces/UnifiedLogs/components/LogLevelDot'
import { LogPanelEmptyState } from '@/components/interfaces/UnifiedLogs/components/LogPanelEmptyState'
import {
  LogStepSummary,
  LogTimeline,
} from '@/components/interfaces/UnifiedLogs/components/LogTimeline'
import { LogTypeIcon } from '@/components/interfaces/UnifiedLogs/components/LogTypeIcon'
import type { ColumnSchema } from '@/components/interfaces/UnifiedLogs/UnifiedLogs.schema'
import { getEventMessageDisplay } from '@/components/interfaces/UnifiedLogs/UnifiedLogs.utils'
import { DataTableColumnStatusCode } from '@/components/ui/DataTable/DataTableColumn/DataTableColumnStatusCode'
import { DetailSectionHeader } from '@/components/ui/DataTable/DetailSectionHeader'
import { RawJsonView } from '@/components/ui/RawJsonView'
import type { User } from '@/data/auth/users-infinite-query'

export const Route = createFileRoute('/dev-correlated-logs-scene')({
  component: CorrelatedLogsScene,
  validateSearch: (search: Record<string, unknown>) => ({
    shot: Number(search.shot) || 1,
    // Export mode hides the on-screen label and prompt so frames can be captured clean
    export: search.export === '1' || search.export === 1 ? 1 : undefined,
  }),
})

const START = Date.parse('2026-12-04T14:32:07.118Z')
const RAY_ID = '8f3c21a9be4d77e0-SYD'
const USER_ID = '6f1d2c3b-9a8e-4f7d-b1c2-3e4f5a6b7c8d'

function log(
  id: string,
  offsetMs: number,
  fields: Omit<ColumnSchema, 'id' | 'date' | 'timestamp'>
): ColumnSchema {
  const ms = START + offsetMs
  return { id, date: new Date(ms), timestamp: ms * 1000, ...fields }
}

const base = { method: null, pathname: null, status: null, level: 'success' as const }

const REQUEST_LOGS: ColumnSchema[] = [
  log('gw', 0, {
    log_type: 'edge',
    method: 'POST',
    pathname: '/functions/v1/checkout',
    status: 500,
    level: 'error',
    event_message: 'POST | 500 | /functions/v1/checkout',
    auth_user: USER_ID,
  }),
  log('fn-edge', 4, {
    log_type: 'edge function',
    method: 'POST',
    pathname: '/checkout',
    status: 500,
    level: 'error',
    event_message: 'POST | 500 | /checkout',
  }),
  log('fn-boot', 9, {
    ...base,
    log_type: 'edge function runtime',
    event_message: 'booted (time: 21ms)',
  }),
  log('fn-cart', 31, {
    ...base,
    log_type: 'edge function runtime',
    event_message: 'Loading cart for user 6f1d2c3b',
  }),
  log('rest-cart', 38, {
    log_type: 'postgrest',
    method: 'GET',
    pathname: '/rest/v1/cart_items',
    status: 200,
    level: 'success',
    event_message: 'GET | 200 | /rest/v1/cart_items',
  }),
  log('pg-select', 41, {
    ...base,
    log_type: 'postgres',
    event_message: 'select * from public.cart_items where user_id = $1',
  }),
  log('fn-order', 87, {
    ...base,
    log_type: 'edge function runtime',
    event_message: 'Creating order for 3 items',
  }),
  log('pg-insert', 93, {
    ...base,
    log_type: 'postgres',
    level: 'error',
    event_message: 'duplicate key value violates unique constraint "orders_idempotency_key_key"',
  }),
  log('fn-error', 96, {
    ...base,
    log_type: 'edge function runtime',
    level: 'error',
    event_message: 'Error: Order already exists for idempotency key ck_9QhT2',
  }),
]

const USER_LOGS: ColumnSchema[] = [
  log('u-login', -540_000, {
    ...base,
    log_type: 'auth',
    event_message: JSON.stringify({ msg: 'Login', path: '/token', method: 'POST', status: 200 }),
  }),
  log('u-token', -540_012, {
    log_type: 'edge',
    method: 'POST',
    pathname: '/auth/v1/token',
    status: 200,
    level: 'success',
    event_message: 'POST | 200 | /auth/v1/token',
  }),
  log('u-products', -310_000, {
    log_type: 'edge',
    method: 'GET',
    pathname: '/rest/v1/products',
    status: 200,
    level: 'success',
    event_message: 'GET | 200 | /rest/v1/products',
  }),
  log('u-avatar', -250_000, {
    log_type: 'storage',
    method: 'GET',
    pathname: '/storage/v1/object/avatars/maya.png',
    status: 200,
    level: 'success',
    event_message: 'GET | 200 | /storage/v1/object/avatars/maya.png',
  }),
  log('u-cart', -62_000, {
    log_type: 'edge',
    method: 'POST',
    pathname: '/rest/v1/cart_items',
    status: 201,
    level: 'success',
    event_message: 'POST | 201 | /rest/v1/cart_items',
  }),
  log('u-checkout-1', -4_000, {
    log_type: 'edge',
    method: 'POST',
    pathname: '/functions/v1/checkout',
    status: 200,
    level: 'success',
    event_message: 'POST | 200 | /functions/v1/checkout',
  }),
  REQUEST_LOGS[0],
].sort((a, b) => a.date.getTime() - b.date.getTime())

const USER = {
  id: USER_ID,
  email: 'maya.chen@example.com',
  raw_user_meta_data: { full_name: 'Maya Chen' },
  created_at: '2026-09-12T08:14:00.000Z',
  last_sign_in_at: '2026-12-04T14:23:07.000Z',
  is_anonymous: false,
  providers: ['email'],
} as unknown as User

function formatClock(ms: number) {
  return new Date(ms).toISOString().slice(11, 23)
}

function formatOffset(ms: number) {
  if (ms < 1000) return `+${Math.round(ms)} ms`
  return `+${(ms / 1000).toFixed(2)} s`
}

function formatAgo(ms: number) {
  const s = Math.round((START - ms) / 1000)
  if (s < 60) return s <= 0 ? 'now' : `${s}s ago`
  return `${Math.round(s / 60)}m ago`
}

const TAB = 'py-2.5 data-[state=active]:shadow-none'

// Every shot is laid out on a 1920×1080 stage, then zoomed to fit the window so text stays crisp
const STAGE_W = 1920
const STAGE_H = 1080

function useStageZoom() {
  const [zoom, setZoom] = useState(1)
  useEffect(() => {
    const update = () =>
      setZoom(Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H))
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return zoom
}

function Card({ children, width = 480 }: { children: React.ReactNode; width?: number }) {
  return (
    <div
      style={{ width }}
      className="flex flex-col overflow-hidden rounded-lg border bg-card shadow-2xl shadow-black/40"
    >
      {children}
    </div>
  )
}

const timelineTimeLabel = (l: ColumnSchema) =>
  l.id === REQUEST_LOGS[0].id ? formatClock(START) : formatOffset(l.date.getTime() - START)

function OverviewStandIn({ log }: { log: ColumnSchema }) {
  return (
    <>
      <DetailSectionHeader
        title="Logged"
        icon={ClockIcon}
        className="border-b"
        summary={formatClock(log.date.getTime())}
      />
      <dl className="grid grid-cols-[96px_1fr] gap-x-4 gap-y-2 p-4 font-mono text-xs">
        <dt className="text-foreground-lighter">Source</dt>
        <dd className="text-foreground-light">{log.log_type}</dd>
        <dt className="text-foreground-lighter">Level</dt>
        <dd className="text-foreground-light">{log.level}</dd>
        <dt className="text-foreground-lighter">Message</dt>
        <dd className="break-words text-foreground-light">{log.event_message}</dd>
        <dt className="text-foreground-lighter">request_id</dt>
        <dd className="text-foreground-light">{RAY_ID}</dd>
      </dl>
    </>
  )
}

function rawJsonFor(log: ColumnSchema) {
  return {
    id: log.id,
    log_type: log.log_type,
    timestamp: log.timestamp,
    level: log.level,
    event_message: log.event_message,
    metadata: { request_id: RAY_ID, 'request.headers.cf_ray': RAY_ID },
  }
}

type PanelState = {
  tab: string
  openId: string
  highlightId: string
  isExpanded: boolean
  isLoading: boolean
}

const INITIAL: PanelState = {
  tab: 'overview',
  openId: 'gw',
  highlightId: 'gw',
  isExpanded: false,
  isLoading: false,
}

// Shot 1 script: open the failing request, load its timeline, walk down to the Postgres error,
// open that log, then show its JSON and the signed-in user
const SCRIPT: { at: number; patch: Partial<PanelState> }[] = [
  { at: 0, patch: INITIAL },
  { at: 1400, patch: { tab: 'timeline', isLoading: true } },
  { at: 2300, patch: { isLoading: false } },
  { at: 3600, patch: { isExpanded: true } },
  ...['fn-edge', 'fn-boot', 'fn-cart', 'rest-cart', 'pg-select', 'fn-order', 'pg-insert'].map(
    (id, i) => ({ at: 4400 + i * 380, patch: { highlightId: id } })
  ),
  { at: 7800, patch: { openId: 'pg-insert', tab: 'overview' } },
  { at: 10200, patch: { tab: 'raw-json' } },
  { at: 12400, patch: { openId: 'gw', highlightId: 'gw', tab: 'user' } },
]
const SCRIPT_LENGTH = 15500

function useScript(isPlaying: boolean, runId: number) {
  const [state, setState] = useState(INITIAL)
  useEffect(() => {
    if (!isPlaying) return
    let timers: ReturnType<typeof setTimeout>[] = []
    const play = () => {
      timers = SCRIPT.map(({ at, patch }) =>
        setTimeout(() => setState((s) => ({ ...s, ...patch })), at)
      )
      timers.push(setTimeout(play, SCRIPT_LENGTH))
    }
    play()
    return () => timers.forEach(clearTimeout)
  }, [isPlaying, runId])
  return { state, setState }
}

function LogPanel({
  state,
  onChange,
  width = 520,
}: {
  state: PanelState
  onChange: (patch: Partial<PanelState>) => void
  width?: number
}) {
  const open = REQUEST_LOGS.find((l) => l.id === state.openId) ?? REQUEST_LOGS[0]

  return (
    <Card width={width}>
      <div className="flex h-10 min-w-0 items-center px-4">
        <LogStepSummary key={open.id} log={open} />
      </div>
      <Tabs value={state.tab} onValueChange={(tab) => onChange({ tab })}>
        <TabsList className="gap-x-5 px-4">
          <TabsTrigger value="overview" className={TAB}>
            Overview
          </TabsTrigger>
          <TabsTrigger value="raw-json" className={TAB}>
            Raw JSON
          </TabsTrigger>
          <TabsTrigger value="timeline" className={TAB}>
            Timeline
          </TabsTrigger>
          <TabsTrigger value="user" className={TAB}>
            User
          </TabsTrigger>
          <TabsIndicator />
        </TabsList>
        <div style={{ height: width > 600 ? 400 : 340 }} className="overflow-hidden">
          <TabsContent value="overview" className="mt-0">
            <OverviewStandIn log={open} />
          </TabsContent>
          <TabsContent value="raw-json" className="mt-0 py-2">
            <RawJsonView copyLabel="Copy log as JSON" data={rawJsonFor(open)} />
          </TabsContent>
          <TabsContent value="timeline" className="stagger-in mt-0 py-2">
            {state.isLoading ? (
              <div className="flex flex-col gap-3 p-4" aria-label="Loading related logs">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-9 w-full" />
                ))}
              </div>
            ) : (
              <LogTimeline
                aria-label="Related logs"
                logs={REQUEST_LOGS}
                activeLogId={state.highlightId}
                onSelectLog={(l) => onChange({ openId: l.id, highlightId: l.id, tab: 'overview' })}
                collapsedStepCount={state.isExpanded ? undefined : 3}
                getTimeLabel={timelineTimeLabel}
              />
            )}
          </TabsContent>
          <TabsContent value="user" className="mt-0">
            <UserCard
              user={USER}
              variant="outline"
              href="#"
              linkLabel="Open in Authentication"
              className="mx-4 mb-2 mt-3"
            />
            <DetailSectionHeader
              title="Recent activity"
              icon={UserIcon}
              className="border-y"
              summary="Last 24 hours"
            />
            <div className="stagger-in py-2">
              <LogTimeline
                aria-label="User activity"
                logs={USER_LOGS.slice(-5)}
                activeLogId="gw"
                getTimeLabel={(l) => formatAgo(l.date.getTime())}
              />
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </Card>
  )
}

function AnimatedShot({
  isPlaying,
  runId,
  width,
}: {
  isPlaying: boolean
  runId: number
  width?: number
}) {
  const { state, setState } = useScript(isPlaying, runId)
  return (
    <LogPanel
      state={state}
      width={width}
      onChange={(patch) => setState((s) => ({ ...s, ...patch }))}
    />
  )
}

function TimelineShot() {
  const [activeId, setActiveId] = useState('pg-insert')
  return (
    <Card width={560}>
      <div className="stagger-in py-2">
        <LogTimeline
          aria-label="Related logs"
          logs={REQUEST_LOGS}
          activeLogId={activeId}
          onSelectLog={(l) => setActiveId(l.id)}
          getTimeLabel={timelineTimeLabel}
        />
      </div>
    </Card>
  )
}

function HeadersShot() {
  return (
    <Card width={520}>
      <div className="flex flex-col divide-y">
        {REQUEST_LOGS.map((l) => (
          <div key={l.id} className="flex h-10 items-center px-4">
            <LogStepSummary log={l} />
          </div>
        ))}
      </div>
    </Card>
  )
}

function UserShot() {
  return (
    <Card width={520}>
      <UserCard
        user={USER}
        variant="outline"
        href="#"
        linkLabel="Open in Authentication"
        className="mx-4 mb-2 mt-3"
      />
      <DetailSectionHeader
        title="Recent activity"
        icon={UserIcon}
        className="border-y"
        summary="Last 24 hours"
      />
      <div className="stagger-in py-2">
        <LogTimeline
          aria-label="User activity"
          logs={USER_LOGS}
          activeLogId="gw"
          getTimeLabel={(l) => formatAgo(l.date.getTime())}
        />
      </div>
    </Card>
  )
}

function EmptyStatesShot() {
  return (
    <div className="flex gap-8">
      <Card width={400}>
        <LogPanelEmptyState
          icon={RouteIcon}
          title="No related logs"
          description="Logs appear here when they share a request, trace, or function execution ID."
        />
      </Card>
      <Card width={400}>
        <LogPanelEmptyState
          icon={UserIcon}
          title="No signed-in user"
          description="This request used the anon role rather than a user's access token."
        />
      </Card>
    </div>
  )
}

// ---- Story shot: scroll the logs list, pick out the failing request, slide the panel in ----

const NOISE: Omit<ColumnSchema, 'id' | 'date' | 'timestamp'>[] = [
  { log_type: 'edge', method: 'GET', pathname: '/rest/v1/products', status: 200, level: 'success' },
  { ...base, log_type: 'postgres', event_message: 'select * from public.products limit 24' },
  {
    log_type: 'edge',
    method: 'GET',
    pathname: '/storage/v1/object/public/img/hero.webp',
    status: 200,
    level: 'success',
  },
  { log_type: 'edge', method: 'POST', pathname: '/auth/v1/token', status: 200, level: 'success' },
  { ...base, log_type: 'auth', event_message: JSON.stringify({ msg: 'Login', status: 200 }) },
  {
    log_type: 'edge',
    method: 'GET',
    pathname: '/rest/v1/cart_items',
    status: 200,
    level: 'success',
  },
  {
    log_type: 'edge',
    method: 'PATCH',
    pathname: '/rest/v1/profiles',
    status: 204,
    level: 'success',
  },
  { log_type: 'edge', method: 'GET', pathname: '/rest/v1/orders', status: 401, level: 'warning' },
  { ...base, log_type: 'edge function runtime', event_message: 'Sending receipt email' },
  {
    log_type: 'edge',
    method: 'GET',
    pathname: '/realtime/v1/websocket',
    status: 101,
    level: 'success',
  },
  { ...base, log_type: 'postgres', event_message: 'checkpoint complete: wrote 312 buffers' },
  {
    log_type: 'edge',
    method: 'POST',
    pathname: '/rest/v1/rpc/search_products',
    status: 200,
    level: 'success',
  },
]

const TARGET_INDEX = 30
const LIST_ROWS: ColumnSchema[] = Array.from({ length: 80 }, (_, i) => {
  // Newest first, like the logs table
  const offset = (TARGET_INDEX - i) * 137
  if (i === TARGET_INDEX) return REQUEST_LOGS[0]
  return log(`noise-${i}`, offset, NOISE[(i * 7) % NOISE.length])
})

// The story is laid out in these units, then zoomed up to fill the 1920×1080 stage
const STORY_ZOOM = 1.4
const STORY_W = STAGE_W / STORY_ZOOM
const STORY_H = STAGE_H / STORY_ZOOM
const ROW_H = 34
const PANEL_W = 820
// Log row columns line up across this width, centred on the stage
const LIST_W = 1100
// Rows ripple in top to bottom this far apart
const ROW_IN_STAGGER_MS = 22
const ROWS_IN_VIEW = 24
const SELECTED_ROW_TOP = 56

function LogListRow({
  row,
  isSelected,
  isDimmed,
  style,
}: {
  row: ColumnSchema
  isSelected: boolean
  isDimmed: boolean
  style?: React.CSSProperties
}) {
  const hasRequest = !!row.method && !!row.pathname
  return (
    <div
      style={{ height: ROW_H, paddingInline: (STORY_W - LIST_W) / 2 + 16, ...style }}
      className={cn(
        'flex items-center gap-4 border-b border-default/50 font-mono text-[13px] transition-[background-color,opacity] duration-200',
        isSelected && 'bg-surface-300',
        isDimmed && 'opacity-15'
      )}
    >
      <span className="w-[108px] shrink-0 text-foreground-lighter">
        {formatClock(row.date.getTime()).slice(0, 12)}
      </span>
      <span className="flex w-3 justify-center">
        <LogLevelDot level={row.level} />
      </span>
      <LogTypeIcon type={row.log_type} className="shrink-0 text-foreground-lighter" />
      <span className="w-10 shrink-0">
        {row.status !== null && row.status !== undefined && (
          <DataTableColumnStatusCode value={row.status} level={row.level ?? undefined} />
        )}
      </span>
      <span className="w-14 shrink-0 text-foreground-lighter">{hasRequest ? row.method : ''}</span>
      <span className="min-w-0 flex-1 truncate text-foreground-light">
        {hasRequest
          ? row.pathname
          : getEventMessageDisplay(row.log_type, row.event_message).message}
      </span>
    </div>
  )
}

type StoryPhase = 'loading' | 'scrolling' | 'settled' | 'selected' | 'panel' | 'zoomed' | 'out'

const STORY_BEATS: { at: number; phase: StoryPhase }[] = [
  { at: 300, phase: 'settled' },
  { at: 3400, phase: 'selected' },
  { at: 4200, phase: 'panel' },
]
const STORY_LENGTH = 4200 + SCRIPT_LENGTH

const SCROLL: Record<StoryPhase, { y: number; ms: number }> = {
  loading: { y: 0, ms: 0 },
  scrolling: { y: 0, ms: 0 },
  settled: { y: TARGET_INDEX * ROW_H - (STORY_H - ROW_H) / 2, ms: 1400 },
  selected: { y: TARGET_INDEX * ROW_H - (STORY_H - ROW_H) / 2, ms: 1400 },
  panel: { y: TARGET_INDEX * ROW_H - SELECTED_ROW_TOP, ms: 380 },
  zoomed: { y: TARGET_INDEX * ROW_H - SELECTED_ROW_TOP, ms: 380 },
  out: { y: TARGET_INDEX * ROW_H - SELECTED_ROW_TOP, ms: 380 },
}

function StoryCycle({ isPlaying }: { isPlaying: boolean }) {
  const [phase, setPhase] = useState<StoryPhase>('scrolling')
  useEffect(() => {
    if (!isPlaying) return
    const timers = STORY_BEATS.map(({ at, phase }) => setTimeout(() => setPhase(phase), at))
    return () => timers.forEach(clearTimeout)
  }, [isPlaying])

  return (
    <StoryView phase={phase}>
      <AnimatedShot isPlaying={isPlaying} runId={0} width={PANEL_W} />
    </StoryView>
  )
}

function StoryView({ phase, children }: { phase: StoryPhase; children: React.ReactNode }) {
  const isPicked =
    phase === 'selected' || phase === 'panel' || phase === 'zoomed' || phase === 'out'
  const isPanelOpen = phase === 'panel' || phase === 'zoomed' || phase === 'out'
  const isLeaving = phase === 'out'
  const scroll = SCROLL[phase]

  return (
    <div className="relative overflow-hidden" style={{ width: STORY_W, height: STORY_H }}>
      <style>{`@keyframes scene-row-in { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
        @keyframes scene-row-out { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateY(-8px); } }`}</style>
      {/* Pushes in only after the picked log has opened in the panel */}
      <div
        className="absolute inset-0"
        style={{
          transform: `scale(${STORY_PUSH[phase]})`,
          transformOrigin: '50% 25%',
          transition: 'transform 900ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          style={{
            transform: `translateY(${-scroll.y}px)`,
            transition: `transform ${scroll.ms}ms cubic-bezier(0.45, 0, 0.15, 1)`,
          }}
        >
          {LIST_ROWS.map((row, i) => (
            <LogListRow
              key={row.id}
              row={row}
              isSelected={row.id === 'gw' && isPicked}
              isDimmed={row.id !== 'gw' && isPicked}
              style={{ animation: rowAnimation(i, isLeaving) }}
            />
          ))}
        </div>
        <div
          className="absolute"
          style={{
            left: (STORY_W - PANEL_W) / 2,
            top: SELECTED_ROW_TOP + ROW_H + 14,
            opacity: isPanelOpen && !isLeaving ? 1 : 0,
            transform: isLeaving ? 'translateY(40px)' : `translateY(${isPanelOpen ? 0 : 40}px)`,
            transition: isLeaving
              ? `transform ${PANEL_EXIT_MS}ms cubic-bezier(0.7, 0, 0.84, 0), opacity ${PANEL_EXIT_MS}ms cubic-bezier(0.7, 0, 0.84, 0)`
              : 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1) 80ms, opacity 200ms ease 80ms',
          }}
        >
          {isPanelOpen && children}
        </div>
      </div>
    </div>
  )
}

const PANEL_EXIT_MS = 200
// A touch quicker than the ripple in, so the next card lands sooner
const ROW_OUT_STAGGER_MS = 15

/** Rows leave by reversing how they arrived: the same fade and drift, bottom to top */
function rowAnimation(index: number, isLeaving: boolean) {
  if (!isLeaving) {
    return `scene-row-in 220ms cubic-bezier(0.16, 1, 0.3, 1) ${Math.min(index, ROWS_IN_VIEW) * ROW_IN_STAGGER_MS}ms both`
  }
  const firstVisible = TARGET_INDEX - 2
  const order = Math.min(Math.max(index - firstVisible, 0), ROWS_IN_VIEW)
  const delay = PANEL_EXIT_MS + (ROWS_IN_VIEW - order) * ROW_OUT_STAGGER_MS
  return `scene-row-out 220ms cubic-bezier(0.7, 0, 0.84, 0) ${delay}ms both`
}

const STORY_PUSH: Record<StoryPhase, number> = {
  loading: 1,
  scrolling: 1,
  settled: 1,
  selected: 1,
  panel: 1,
  zoomed: 1.25,
  out: 1.25,
}

function StoryShot({ isPlaying, runId }: { isPlaying: boolean; runId: number }) {
  const [cycle, setCycle] = useState(0)
  useEffect(() => {
    if (!isPlaying) return
    const timer = setTimeout(() => setCycle((c) => c + 1), STORY_LENGTH)
    return () => clearTimeout(timer)
  }, [isPlaying, cycle])
  return <StoryCycle key={`${runId}-${cycle}`} isPlaying={isPlaying} />
}

// ---- Film shot: the launch story on a 128 BPM grid, with synthesised key clicks ----

// Matches "Arterial" by Shiruky (Epidemic Sound), whose beat grid starts at 0:00
const BPM = 125
// Text decodes in this many clicked steps, using these glyphs
const SCRAMBLE_STEPS = 9
const SCRAMBLE_GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789/-._:#*+='
// Edit of the track: from its beat 59 (drop lands on film beat 5) until the bar line at film
// beat 33, where it cuts back to its drop impact and fades, so the film ends on that same hit
const MUSIC_URL = '/dev-scene/arterial-film.mp3'
const MUSIC_START_BEAT = 0
const MUSIC_LEVEL = 0.6
const SPB = 60 / BPM
// Picture lands one frame before its click so they read as one hit
const LEAD = 1 / 30
const TYPE_FONT = '"Scene Mono", "Source Code Pro", ui-monospace, monospace'
const TYPE_SIZE = 60

type FilmState = {
  scene: 'blank' | 'head' | 'brand' | 'story' | 'surfaces' | 'logo'
  headLeft: string
  headRight: string
  brandStep: 0 | 1 | 2
  brandScramble: number
  surfaces: number
  labelStep: 0 | 1 | 2
  isToday: boolean
  todayScramble: number
  logo: 0 | 1 | 2
  phase: StoryPhase
  panel: PanelState
}

const FILM_INITIAL: FilmState = {
  scene: 'blank',
  headLeft: '',
  headRight: '',
  brandStep: 0,
  brandScramble: 0,
  surfaces: 0,
  labelStep: 0,
  isToday: false,
  todayScramble: 0,
  logo: 0,
  phase: 'scrolling',
  panel: INITIAL,
}

type Click = {
  p?: number
  v?: number
  heavy?: boolean
  kind?: 'click' | 'whoosh' | 'boom' | 'blip' | 'error' | 'brush'
  dur?: number
}
type Cue = { b: number; apply?: (s: FilmState) => FilmState; click?: Click | null }

function buildCues(): Cue[] {
  const cues: Cue[] = []
  // Everything after the opening line plays this many beats later
  let shift = 0
  const at = (
    b: number,
    patch: Partial<FilmState> | ((s: FilmState) => FilmState) | null,
    click: Click | null = {}
  ) =>
    cues.push({
      b: b + shift,
      apply:
        patch === null
          ? undefined
          : typeof patch === 'function'
            ? patch
            : (s) => ({ ...s, ...patch }),
      click,
    })
  // Text decodes in discrete clicked steps that slow into the lock, one beat long
  const scrambleCues = (start: number, patch: (k: number) => Partial<FilmState>) => {
    for (let k = 0; k <= SCRAMBLE_STEPS; k++) {
      const isLock = k === SCRAMBLE_STEPS
      at(
        start + Math.pow(k / SCRAMBLE_STEPS, 1.8),
        patch(k),
        isLock ? { heavy: true } : { p: 1.5, v: 0.4 }
      )
    }
  }

  const panel = (patch: Partial<PanelState>) => (s: FilmState) => ({
    ...s,
    panel: { ...s.panel, ...patch },
  })

  // 1. The problem, on the centre line
  at(0, { scene: 'head', headLeft: 'A request' })
  at(0.5, { headLeft: 'A request fails.' })
  at(1.5, { headRight: '500' }, { heavy: true })
  at(1.5, null, { kind: 'error', v: 0.8 })
  shift = 4

  // 2. "Introducing" a beat early, then the name scrambles and locks on the drop
  at(-1, { scene: 'brand', brandStep: 1 }, { heavy: true, p: 0.9 })
  scrambleCues(0, (k) => ({ brandStep: 2, brandScramble: k }))
  at(1, null, { kind: 'boom', v: 0.6 })

  // 3. Real UI: logs scroll past, the failing request gets picked
  // Rows ripple in on the beat after the name, with a brush stroke
  at(2, { scene: 'story', phase: 'loading', panel: INITIAL }, null)
  at(2, null, { kind: 'brush', dur: (ROWS_IN_VIEW * ROW_IN_STAGGER_MS) / 1000, v: 0.9 })
  at(3, { phase: 'settled' }, null)
  at(3, null, { kind: 'whoosh', dur: 0.7, v: 0.7 })
  // Soft ticks as rows pass, slowing with the scroll
  for (let k = 0; k < 16; k++) {
    at(3.1 + 2.8 * Math.pow(k / 15, 1.6), null, { p: 1.6, v: 0.12 + (1 - k / 15) * 0.1 })
  }
  at(6, { phase: 'selected' }, { heavy: true })
  at(6, null, { kind: 'blip', v: 0.7 })

  // 4. The panel opens under the row and follows the request
  at(7, { phase: 'panel' }, { heavy: true, p: 0.8 })
  at(7, null, { kind: 'whoosh', dur: 0.35, v: 0.5, p: 0.9 })
  // Once the log is open, push in on it
  at(7.75, { phase: 'zoomed' }, { p: 0.7, v: 0.5 })
  at(8.5, panel({ tab: 'timeline', isLoading: true }))
  at(9.25, panel({ isLoading: false }), { p: 1.2 })
  // A tick per row as the timeline steps in (rows land 35ms apart)
  const rowTicks = (from: number, count: number) => {
    for (let i = 0; i < count; i++)
      at(from + (i * 0.035) / SPB, null, { p: 1.4 + i * 0.06, v: 0.25 })
  }
  rowTicks(9.25, 4)
  at(10.5, panel({ isExpanded: true }), { heavy: true })
  rowTicks(10.5, 6)
  // Highlight slows as it lands on the culprit
  const WALK = ['fn-edge', 'fn-boot', 'fn-cart', 'rest-cart', 'pg-select', 'fn-order', 'pg-insert']
  WALK.forEach((id, k) =>
    at(11.25 + 2 * Math.pow(k / (WALK.length - 1), 1.8), panel({ highlightId: id }), {
      p: 1 + k * 0.08,
      v: 0.6,
      heavy: k === WALK.length - 1,
    })
  )
  at(14.25, panel({ openId: 'pg-insert', tab: 'overview' }), { heavy: true })
  at(14.25, null, { kind: 'error', v: 0.7 })
  at(15.75, panel({ tab: 'raw-json' }))

  // 5. Who it happened to
  at(17.25, panel({ openId: 'gw', highlightId: 'gw', tab: 'user' }), { heavy: true })
  at(17.25, null, { kind: 'blip', v: 0.6, p: 0.85 })

  // 6. Everywhere you read logs
  // "Available" then "in", then the surfaces slide through on every beat
  // The UI leaves in stages: panel drops away, rows sweep out, the picked row snaps shut
  at(19.5, { phase: 'out' }, null)
  at(19.5, null, { kind: 'whoosh', dur: 0.3, v: 0.5, p: 0.8 })
  at(19.75, null, { kind: 'brush', dur: 0.4, v: 0.7, p: 0.8 })
  at(20.75, null, { p: 0.7, v: 0.6 })
  at(21, { scene: 'surfaces', labelStep: 1, surfaces: 0 })
  at(21.5, { labelStep: 2 })
  at(22, { surfaces: 1 })
  at(23, { surfaces: 2 })
  at(24, { surfaces: 3 })
  at(25, { surfaces: 4 }, { heavy: true })
  scrambleCues(26, (k) => ({ isToday: true, todayScramble: k }))

  // 7. Sign-off: on the bar's downbeat the track cuts to its drop impact under the bolt,
  // the wordmark follows a beat later, then cut to black as the impact rings out
  at(29, { scene: 'logo', logo: 1 }, { heavy: true, p: 0.8 })
  at(29, null, { kind: 'boom', v: 0.6 })
  at(30, { logo: 2 }, { heavy: true })
  at(32, { scene: 'blank' }, null)

  return cues.sort((a, b) => a.b - b.b)
}

const CUES = buildCues()
const FILM_END_BEAT = 37.5

function createClickSynth(ctx: BaseAudioContext) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -14
  compressor.ratio.value = 4
  const master = ctx.createGain()
  master.gain.value = 0.85
  master.connect(compressor).connect(ctx.destination)

  const env = (g: GainNode, t: number, peak: number, decay: number) => {
    g.gain.setValueAtTime(peak, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
  }

  const click = (t: number, { p = 1, v = 1, heavy = false }: Click) => {
    const jitter = 0.92 + Math.random() * 0.16
    const tick = (tt: number, vv: number, freq: number) => {
      const src = ctx.createBufferSource()
      const bp = ctx.createBiquadFilter()
      const g = ctx.createGain()
      src.buffer = noise
      bp.type = 'bandpass'
      bp.frequency.value = freq * jitter * p
      bp.Q.value = 1.4
      env(g, tt, vv, 0.018)
      src.connect(bp).connect(g).connect(master)
      src.start(tt)
      src.stop(tt + 0.03)
    }
    tick(t, 0.9 * v, 3800)
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    if (heavy) {
      osc.frequency.setValueAtTime(170 * p, t)
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.07)
      env(g, t, 0.9, 0.11)
      osc.start(t)
      osc.stop(t + 0.13)
      tick(t + 0.004, 0.8, 2400)
    } else {
      osc.frequency.setValueAtTime(210 * jitter * p, t)
      osc.frequency.exponentialRampToValueAtTime(120 * p, t + 0.03)
      env(g, t, 0.35 * v, 0.035)
      osc.start(t)
      osc.stop(t + 0.04)
    }
    osc.connect(g).connect(master)
    tick(t + 0.055, 0.35 * v, 5200)
  }

  const dispose = () => {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.01)
    setTimeout(() => master.disconnect(), 200)
  }

  // Filtered noise swept up or down: scroll starts and panel moves
  const whoosh = (t: number, dur: number, v: number, isRising: boolean) => {
    // Kept low and narrow so it reads as air moving, not a cartoon swoosh
    const src = ctx.createBufferSource()
    const lp = ctx.createBiquadFilter()
    const hp = ctx.createBiquadFilter()
    const g = ctx.createGain()
    src.buffer = noise
    src.loop = true
    hp.type = 'highpass'
    hp.frequency.value = 250
    lp.type = 'lowpass'
    lp.Q.value = 0.5
    lp.frequency.setValueAtTime(isRising ? 700 : 2000, t)
    lp.frequency.exponentialRampToValueAtTime(isRising ? 2000 : 700, t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.14 * v, t + dur * 0.4)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(hp).connect(lp).connect(g).connect(master)
    src.start(t)
    src.stop(t + dur + 0.05)
  }

  // A finger dragged down stiff bristles: tiny bright bursts, quickening and climbing
  const brush = (t: number, dur: number, v: number, isRising: boolean) => {
    const count = 24
    for (let i = 0; i < count; i++) {
      const k = i / (count - 1)
      const tt = t + dur * Math.pow(k, 0.8)
      const src = ctx.createBufferSource()
      const bp = ctx.createBiquadFilter()
      const g = ctx.createGain()
      src.buffer = noise
      bp.type = 'bandpass'
      const pitch = isRising ? k : 1 - k
      bp.frequency.value = (2600 + pitch * 3400) * (0.9 + Math.random() * 0.2)
      bp.Q.value = 2.2
      env(g, tt, 0.16 * v * (0.5 + 0.5 * k), 0.012)
      src.connect(bp).connect(g).connect(master)
      src.start(tt, Math.random() * 0.5)
      src.stop(tt + 0.02)
    }
  }

  // Sub drop under big moments: the name and the logo
  const boom = (t: number, v: number) => {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(110, t)
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.45)
    env(g, t, 0.9 * v, 0.7)
    osc.connect(g).connect(master)
    osc.start(t)
    osc.stop(t + 0.75)
  }

  const tone = (t: number, freq: number, v: number, dur: number, type: OscillatorType) => {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    env(g, t, 0.25 * v, dur)
    osc.connect(g).connect(master)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  const play = (t: number, cue: Click) => {
    const { kind = 'click', v = 1, p = 1, dur = 0.5 } = cue
    if (kind === 'whoosh') return whoosh(t, dur, v, p >= 1)
    if (kind === 'boom') return boom(t, v)
    if (kind === 'brush') return brush(t, dur, v, p >= 1)
    // Bright two-note ping for a found row
    if (kind === 'blip') {
      tone(t, 1320 * p, v, 0.09, 'sine')
      tone(t + 0.07, 1760 * p, v * 0.8, 0.12, 'sine')
      return
    }
    // Falling minor second: something is wrong
    if (kind === 'error') {
      tone(t, 520, v, 0.14, 'triangle')
      tone(t + 0.11, 490, v, 0.22, 'triangle')
      return
    }
    click(t, cue)
  }

  return { play, dispose }
}

/** Plays the cue list on the audio clock: clicks are scheduled up front, picture follows the clock. */
type SceneWindow = Window & {
  __filmStartWallMs?: number
  __renderFilmAudio?: () => Promise<string>
}

/** Renders the film's full mix (music, clicks, effects) offline and returns it as a base64 WAV */
async function renderFilmAudio() {
  const sampleRate = 48000
  const seconds = FILM_END_BEAT * SPB + 0.5
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate)
  const data = await fetch(MUSIC_URL).then((r) => r.arrayBuffer())
  const buffer = await ctx.decodeAudioData(data)
  const synth = createClickSynth(ctx)
  CUES.forEach((cue) => cue.click && synth.play(cue.b * SPB, cue.click))
  const end = FILM_END_BEAT * SPB
  const musicGain = ctx.createGain()
  musicGain.gain.setValueAtTime(MUSIC_LEVEL, 0)
  musicGain.gain.setValueAtTime(MUSIC_LEVEL, end - SPB)
  musicGain.gain.linearRampToValueAtTime(0, end)
  const music = ctx.createBufferSource()
  music.buffer = buffer
  music.connect(musicGain).connect(ctx.destination)
  music.start(0, MUSIC_START_BEAT * SPB)
  return encodeWavBase64(await ctx.startRendering())
}

function encodeWavBase64(audio: AudioBuffer) {
  const channels = audio.numberOfChannels
  const frames = audio.length
  const bytes = new DataView(new ArrayBuffer(44 + frames * channels * 2))
  const text = (offset: number, value: string) =>
    value.split('').forEach((c, i) => bytes.setUint8(offset + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  bytes.setUint32(4, 36 + frames * channels * 2, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  bytes.setUint32(16, 16, true)
  bytes.setUint16(20, 1, true)
  bytes.setUint16(22, channels, true)
  bytes.setUint32(24, audio.sampleRate, true)
  bytes.setUint32(28, audio.sampleRate * channels * 2, true)
  bytes.setUint16(32, channels * 2, true)
  bytes.setUint16(34, 16, true)
  text(36, 'data')
  bytes.setUint32(40, frames * channels * 2, true)
  const data = Array.from({ length: channels }, (_, c) => audio.getChannelData(c))
  let offset = 44
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const v = Math.max(-1, Math.min(1, data[c][i]))
      bytes.setInt16(offset, v < 0 ? v * 0x8000 : v * 0x7fff, true)
      offset += 2
    }
  }
  let binary = ''
  const u8 = new Uint8Array(bytes.buffer)
  for (let i = 0; i < u8.length; i += 0x8000) {
    binary += String.fromCharCode(...u8.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

function useFilm(isPlaying: boolean, runId: number, isExport: boolean) {
  const [state, setState] = useState(FILM_INITIAL)
  const [hasStarted, setHasStarted] = useState(false)
  const ctxRef = useRef<AudioContext | null>(null)
  const stateRef = useRef(FILM_INITIAL)
  const musicBufferRef = useRef<AudioBuffer | null>(null)

  useEffect(() => {
    if (runId === 0) return
    const ctx = ctxRef.current ?? new AudioContext()
    ctxRef.current = ctx
    let raf = 0
    let isCancelled = false
    let music: AudioBufferSourceNode | null = null
    const synth = createClickSynth(ctx)

    const play = async () => {
      await ctx.resume()
      try {
        await document.fonts.load(`${TYPE_SIZE}px "Scene Mono"`)
      } catch {
        // Falls back to the next font in the stack
      }
      if (!musicBufferRef.current) {
        const data = await fetch(MUSIC_URL).then((r) => r.arrayBuffer())
        musicBufferRef.current = await ctx.decodeAudioData(data)
      }
      if (isCancelled) return
      const t0 = ctx.currentTime + 0.2
      CUES.forEach((cue) => cue.click && synth.play(t0 + cue.b * SPB, cue.click))

      const end = t0 + FILM_END_BEAT * SPB
      const musicGain = ctx.createGain()
      musicGain.gain.setValueAtTime(MUSIC_LEVEL, t0)
      musicGain.gain.setValueAtTime(MUSIC_LEVEL, end - SPB)
      musicGain.gain.linearRampToValueAtTime(0, end)
      music = ctx.createBufferSource()
      music.buffer = musicBufferRef.current
      music.connect(musicGain).connect(ctx.destination)
      music.start(t0, MUSIC_START_BEAT * SPB)
      music.stop(end + 0.1)
      // Lets the exporter line captured frames up with the offline-rendered audio
      const startPerfMs = performance.now() + (t0 - ctx.currentTime) * 1000
      ;(window as SceneWindow).__filmStartWallMs = performance.timeOrigin + startPerfMs
      setState(FILM_INITIAL)
      setHasStarted(true)
      let next = 0
      const tick = () => {
        // Headless capture: its audio clock drifts behind wall time, and the soundtrack is
        // rendered offline, so the picture follows the wall clock instead
        const t = isExport
          ? (performance.now() - startPerfMs) / 1000
          : ctx.currentTime - (ctx.outputLatency || 0) - t0
        let draft: FilmState | null = null
        while (next < CUES.length && t >= CUES[next].b * SPB - LEAD) {
          const apply = CUES[next].apply
          if (apply) draft = apply(draft ?? stateRef.current)
          next++
        }
        if (draft) {
          stateRef.current = draft
          setState(draft)
        }
        if (t < FILM_END_BEAT * SPB) raf = requestAnimationFrame(tick)
      }
      stateRef.current = FILM_INITIAL
      raf = requestAnimationFrame(tick)
    }
    void play()

    return () => {
      isCancelled = true
      cancelAnimationFrame(raf)
      synth.dispose()
      music?.stop()
    }
  }, [runId, isExport])

  useEffect(() => {
    const ctx = ctxRef.current
    if (!ctx || !hasStarted) return
    void (isPlaying ? ctx.resume() : ctx.suspend())
  }, [isPlaying, hasStarted])

  return { state, hasStarted }
}

function HeadCard({ left, right }: { left: string; right: string }) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-between whitespace-pre"
      style={{ paddingInline: '16%' }}
    >
      <span>{left}</span>
      <span className="text-destructive">{right}</span>
    </div>
  )
}

function BrandCard({ step, scramble }: { step: 0 | 1 | 2; scramble: number }) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-between whitespace-pre"
      style={{ paddingInline: '16%' }}
    >
      <span style={{ visibility: step >= 1 ? 'visible' : 'hidden' }}>Introducing</span>
      <span className="relative inline-block text-brand">
        <span className="invisible">Connected Logs</span>
        {step >= 2 && (
          <span className="absolute left-0 top-0">
            {/* Locks exactly one beat later, on the music's drop */}
            <ScrambleText text="Connected Logs" step={scramble} />
          </span>
        )}
      </span>
    </div>
  )
}

const SURFACES = ['Dashboard', 'CLI', 'MCP', 'Skills']

/** Holds its width from the start and clicks in when shown; only swapped words slide */
function ClickInWord({ word, isShown }: { word: string; isShown: boolean }) {
  return <span style={{ visibility: isShown ? 'visible' : 'hidden' }}>{word}</span>
}

/** One fixed frame of the decode per step: locked letters grow left to right, the rest are glyphs */
function ScrambleText({ text, step }: { text: string; step: number }) {
  const locked = Math.floor((step / SCRAMBLE_STEPS) * text.length)
  return (
    <>
      {text
        .split('')
        .map((char, i) =>
          i < locked || step >= SCRAMBLE_STEPS || char === ' '
            ? char
            : SCRAMBLE_GLYPHS[(i * 7 + step * 13 + text.length) % SCRAMBLE_GLYPHS.length]
        )
        .join('')}
    </>
  )
}

function SurfacesCard({
  count,
  labelStep,
  isToday,
  todayScramble,
}: {
  count: number
  labelStep: 0 | 1 | 2
  isToday: boolean
  todayScramble: number
}) {
  const widest = SURFACES.reduce((a, b) => (b.length > a.length ? b : a))
  return (
    <div
      className="absolute inset-0 flex items-center justify-between whitespace-pre"
      style={{ paddingInline: '16%' }}
    >
      <span>
        <span className="text-foreground-lighter">
          <ClickInWord word="Available" isShown={labelStep >= 1} />{' '}
          <ClickInWord word="in" isShown={labelStep >= 2} />{' '}
        </span>
        {/* The hidden widest word holds the width so the line never shifts */}
        <span className="relative inline-block">
          <span className="invisible">{widest}</span>
          {/* The new word slides down into place as the old one slides down and out, clipped to the line */}
          <span className="absolute inset-0 overflow-hidden">
            {count > 1 && (
              <span
                key={`out-${count}`}
                className="absolute left-0 top-0"
                style={{
                  animation: 'scene-flip-out 320ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                }}
              >
                {SURFACES[count - 2]}
              </span>
            )}
            {count > 0 && (
              <span
                key={`in-${count}`}
                className="absolute left-0 top-0"
                style={{
                  animation: 'scene-flip-in 320ms cubic-bezier(0.16, 1, 0.3, 1) both',
                }}
              >
                {SURFACES[count - 1]}
              </span>
            )}
          </span>
        </span>
      </span>
      <span className="relative inline-block text-brand">
        <span className="invisible">Today</span>
        {isToday && (
          <span className="absolute left-0 top-0">
            <ScrambleText text="Today" step={todayScramble} />
          </span>
        )}
      </span>
    </div>
  )
}

function LogoCard({ step }: { step: 0 | 1 | 2 }) {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <span className="flex items-center gap-[0.35em]" style={{ fontSize: TYPE_SIZE * 1.4 }}>
        <svg viewBox="0 0 109 113" style={{ height: '1em' }} aria-hidden>
          <path
            d="M63.7076 110.284C60.8481 113.885 55.0502 111.912 54.9813 107.314L53.9738 40.0627L99.1935 40.0627C107.384 40.0627 111.952 49.5228 106.859 55.9374L63.7076 110.284Z"
            fill="#249361"
          />
          <path
            d="M45.317 2.07103C48.1765 -1.53037 53.9745 0.442937 54.0434 5.041L54.4849 72.2922H9.83113C1.64038 72.2922 -2.92775 62.8321 2.1655 56.4175L45.317 2.07103Z"
            fill="#3ECF8E"
          />
        </svg>
        <span style={{ visibility: step === 2 ? 'visible' : 'hidden', fontFamily: 'inherit' }}>
          supabase
        </span>
      </span>
    </div>
  )
}

function FilmShot({
  isPlaying,
  runId,
  isExport,
}: {
  isPlaying: boolean
  runId: number
  isExport: boolean
}) {
  const { state, hasStarted } = useFilm(isPlaying, runId, isExport)
  const isTypeScene = state.scene !== 'story'

  return (
    <div className="relative h-[1080px] w-[1920px] overflow-hidden">
      <style>{`@font-face { font-family: "Scene Mono"; src: url("/dev-scene/geist-mono-latin.woff2") format("woff2"); font-display: block; }
        @keyframes scene-flip-out { from { transform: translateY(0); } to { transform: translateY(110%); } }
        @keyframes scene-flip-in { from { transform: translateY(-110%); } to { transform: translateY(0); } }`}</style>
      {isTypeScene && (
        <div
          className="absolute inset-0 text-foreground"
          style={{ fontFamily: TYPE_FONT, fontSize: TYPE_SIZE }}
        >
          {state.scene === 'head' && <HeadCard left={state.headLeft} right={state.headRight} />}
          {state.scene === 'brand' && (
            <BrandCard step={state.brandStep} scramble={state.brandScramble} />
          )}
          {state.scene === 'surfaces' && (
            <SurfacesCard
              count={state.surfaces}
              labelStep={state.labelStep}
              isToday={state.isToday}
              todayScramble={state.todayScramble}
            />
          )}
          {state.scene === 'logo' && <LogoCard step={state.logo} />}
        </div>
      )}
      {state.scene === 'story' && (
        <div className="absolute inset-0" style={{ zoom: STORY_ZOOM }}>
          <StoryView phase={state.phase}>
            <LogPanel state={state.panel} width={PANEL_W} onChange={() => {}} />
          </StoryView>
        </div>
      )}
      {!hasStarted && (
        <div className="absolute inset-0 grid place-items-center font-mono text-2xl text-foreground-lighter">
          Press Enter to play with sound
        </div>
      )}
    </div>
  )
}

const SHOTS = [
  { title: 'Film: Connected Logs (Enter to play)', zoom: 1 },
  { title: 'Story: logs → panel (animated)', zoom: STORY_ZOOM },
  { title: 'Panel walkthrough (animated)', zoom: 1.7 },
  { title: 'Request timeline', zoom: 1.6 },
  { title: 'Panel headers', zoom: 1.6 },
  { title: 'User activity', zoom: 1.6 },
  { title: 'Empty states', zoom: 1.5 },
]

function CorrelatedLogsScene() {
  const { shot, export: isExport } = Route.useSearch()
  const navigate = Route.useNavigate()
  const stageZoom = useStageZoom()
  const [isChromeHidden, setIsChromeHidden] = useState(isExport === 1)

  useEffect(() => {
    ;(window as SceneWindow).__renderFilmAudio = renderFilmAudio
  }, [])
  const [isPlaying, setIsPlaying] = useState(true)
  const [runId, setRunId] = useState(0)
  const index = Math.min(Math.max(shot, 1), SHOTS.length) - 1

  // Theme tokens are derived on <html>, so a dark wrapper alone doesn't recolor the page
  useEffect(() => {
    const html = document.documentElement
    const previous = { theme: html.dataset.theme, className: html.className }
    html.dataset.theme = 'dark'
    html.classList.remove('light')
    html.classList.add('dark')
    return () => {
      html.dataset.theme = previous.theme
      html.className = previous.className
    }
  }, [])

  useEffect(() => {
    const goTo = (n: number) =>
      void navigate({ search: { shot: n, export: isExport }, replace: true })
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goTo(Math.min(index + 2, SHOTS.length))
      if (e.key === 'ArrowLeft') goTo(Math.max(index, 1))
      if (e.key === 'h') setIsChromeHidden((v) => !v)
      if (e.key === ' ') {
        e.preventDefault()
        setIsPlaying((v) => !v)
      }
      if (e.key === 'r' || e.key === 'Enter') setRunId((v) => v + 1)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [index, navigate, isExport])

  return (
    <div data-theme="dark" className="dark fixed inset-0 overflow-hidden bg-black">
      <style>{`
        @keyframes scene-step-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: none; }
        }
        .stagger-in li { animation: scene-step-in 200ms cubic-bezier(0.16, 1, 0.3, 1) both; }
        ${Array.from({ length: 12 }, (_, i) => `.stagger-in li:nth-child(${i + 1}) { animation-delay: ${i * 35}ms; }`).join('\n')}
      `}</style>
      <div
        className="absolute left-1/2 top-1/2 bg-studio text-foreground"
        style={{
          width: STAGE_W * stageZoom,
          height: STAGE_H * stageZoom,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="flex h-full w-full items-center justify-center"
          style={{ zoom: stageZoom * SHOTS[index].zoom }}
        >
          {index === 0 && <FilmShot isPlaying={isPlaying} runId={runId} isExport={isExport === 1} />}
          {index === 1 && <StoryShot isPlaying={isPlaying} runId={runId} />}
          {index === 2 && <AnimatedShot isPlaying={isPlaying} runId={runId} />}
          {index === 3 && <TimelineShot />}
          {index === 4 && <HeadersShot />}
          {index === 5 && <UserShot />}
          {index === 6 && <EmptyStatesShot />}
        </div>
      </div>
      {!isChromeHidden && (
        <div className="absolute bottom-4 left-4 flex items-center gap-3 rounded-md border bg-surface-100/90 px-3 py-2 font-mono text-xs text-foreground-light">
          <span>
            {index + 1}/{SHOTS.length} · {SHOTS[index].title}
          </span>
          <span className="text-foreground-lighter">
            ← → shots · h hide ·{' '}
            {index === 0
              ? 'enter play · space pause · r restart'
              : index <= 2
                ? 'space pause · r restart'
                : ''}
          </span>
        </div>
      )}
    </div>
  )
}
