import { loadConfig } from './config.js'

export interface Memory {
  id: string
  content: string
  tags: string[]
  source: string
  created_at: string
  score?: number
}

export interface CountResponse {
  count: number
}

export interface RememberResponse {
  id: string
  status: string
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

export async function remember(content: string, tags: string[] = []): Promise<RememberResponse> {
  return request<RememberResponse>('/remember', {
    method: 'POST',
    body: JSON.stringify({ content, tags, source: 'cli' }),
  })
}

export async function recall(query: string, limit = 5, tags: string[] = []): Promise<Memory[]> {
  const params = new URLSearchParams({ q: query, n: String(limit) })
  if (tags.length) params.set('tags', tags.join(','))
  return request<Memory[]>(`/recall?${params}`)
}

export async function list(limit = 10): Promise<Memory[]> {
  return request<Memory[]>(`/list?n=${limit}`)
}

export async function append(id: string, content: string): Promise<RememberResponse> {
  return request<RememberResponse>('/append', {
    method: 'POST',
    body: JSON.stringify({ id, content }),
  })
}

export async function forget(id: string): Promise<{ success: boolean }> {
  return request<{ success: boolean }>('/forget', {
    method: 'POST',
    body: JSON.stringify({ id }),
  })
}

export async function stats(): Promise<{ count: number; tags: Record<string, number> }> {
  return request<{ count: number; tags: Record<string, number> }>('/stats')
}
