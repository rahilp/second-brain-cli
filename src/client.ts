import { loadConfig } from './config.js'
import { mcpToolCall } from './mcpClient.js'

export type WorkspaceLayer = 'personal' | 'company'

export const WORKSPACE_LAYERS: readonly WorkspaceLayer[] = ['personal', 'company']

export function isWorkspaceLayer(value: string): value is WorkspaceLayer {
  return (WORKSPACE_LAYERS as readonly string[]).includes(value)
}

export interface Memory {
  id: string
  content: string
  tags: string[]
  source: string
  created_at: string
  score?: number
  workspace?: WorkspaceLayer
  actor_name?: string | null
}

export interface CountResponse {
  count: number
}

export interface RememberResponse {
  ok: boolean
  id?: string
  duplicate?: boolean
  matchId?: string
  message?: string
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { workerUrl, authToken } = loadConfig()
  const url = `${workerUrl.replace(/\/$/, '')}${path}`
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
      ...options.headers,
    },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`API error ${res.status}: ${text}`)
  }
  return res.json() as Promise<T>
}

export async function apiCount(workerUrl: string, authToken: string): Promise<CountResponse> {
  const url = `${workerUrl.replace(/\/$/, '')}/count`
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${authToken}` },
  })
  if (!res.ok) throw new Error(`Connection failed: ${res.status}`)
  return res.json() as Promise<CountResponse>
}

export async function remember(content: string, tags: string[] = [], workspace?: WorkspaceLayer): Promise<RememberResponse> {
  const body: Record<string, unknown> = { content, tags, source: 'cli' }
  if (workspace) body.workspace = workspace
  return request<RememberResponse>('/capture', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function recall(query: string, limit = 5, tags: string[] = [], workspace?: WorkspaceLayer): Promise<string> {
  const args: Record<string, unknown> = { query, topK: limit }
  if (tags.length) args.tag = tags[0]
  if (workspace) args.workspace = workspace
  return mcpToolCall('recall', args)
}

export async function list(limit = 10, workspace?: WorkspaceLayer): Promise<Memory[]> {
  const ws = workspace ? `&workspace=${workspace}` : ''
  return request<Memory[]>(`/list?n=${limit}${ws}`)
}

export async function append(id: string, content: string): Promise<RememberResponse> {
  return request<RememberResponse>('/append', {
    method: 'POST',
    body: JSON.stringify({ id, addition: content }),
  })
}

export async function forget(id: string): Promise<void> {
  await mcpToolCall('forget', { id })
}

export async function stats(): Promise<{ count: number; avg_importance: number | null; top_tags: string[] }> {
  return request<{ count: number; avg_importance: number | null; top_tags: string[] }>('/stats')
}
