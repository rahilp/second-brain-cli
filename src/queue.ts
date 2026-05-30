import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'

const QUEUE_PATH = join(homedir(), '.config', 'second-brain', 'queue.json')

export type QueueItemType = 'remember' | 'append' | 'forget'

export interface QueueItem {
  id: string
  type: QueueItemType
  payload: Record<string, unknown>
  timestamp: string
}

function load(): QueueItem[] {
  if (!existsSync(QUEUE_PATH)) return []
  try {
    return JSON.parse(readFileSync(QUEUE_PATH, 'utf-8')) as QueueItem[]
  } catch {
    return []
  }
}

function save(items: QueueItem[]): void {
  writeFileSync(QUEUE_PATH, JSON.stringify(items, null, 2), 'utf-8')
}

export function enqueue(type: QueueItemType, payload: Record<string, unknown>): void {
  const items = load()
  items.push({
    id: Math.random().toString(36).slice(2, 10),
    type,
    payload,
    timestamp: new Date().toISOString(),
  })
  save(items)
}

export function peek(): QueueItem[] {
  return load()
}

export function dequeue(id: string): void {
  save(load().filter((item) => item.id !== id))
}

export function isNetworkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  const msg = err.message.toLowerCase()
  return (
    msg.includes('fetch failed') ||
    msg.includes('enotfound') ||
    msg.includes('econnrefused') ||
    msg.includes('econnreset') ||
    msg.includes('network') ||
    msg.includes('etimedout') ||
    err.name === 'TypeError'
  )
}
