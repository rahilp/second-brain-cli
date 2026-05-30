import ora from 'ora'
import chalk from 'chalk'
import { recall } from '../client.js'
import type { Memory } from '../client.js'

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

function formatMemory(mem: Memory, index: number): string {
  const idStr = chalk.dim(mem.id.slice(0, 8))
  const scoreStr = mem.score != null ? chalk.dim(` (${Math.round(mem.score * 100)}%)`) : ''
  const tagsStr = mem.tags.length ? chalk.dim(`  tags: ${mem.tags.join(', ')}`) : ''
  const timeStr = chalk.dim(` · ${timeAgo(mem.created_at)}`)
  const num = chalk.bold(String(index + 1).padStart(2))
  const content = mem.content.length > 120 ? mem.content.slice(0, 117) + '...' : mem.content
  return `  ${num}  ${idStr}  ${content}${scoreStr}\n       ${tagsStr}${timeStr}`
}

export async function runRecall(query: string, options: { limit?: string; tags?: string }): Promise<void> {
  const limit = options.limit ? parseInt(options.limit, 10) : 5
  const tags = options.tags ? options.tags.split(',').map((t) => t.trim()).filter(Boolean) : []

  const spinner = ora('Searching...').start()
  try {
    const results = await recall(query, limit, tags)
    spinner.stop()
    if (!results.length) {
      console.log(chalk.dim('  No memories found.'))
      return
    }
    console.log()
    results.forEach((mem, i) => console.log(formatMemory(mem, i)))
    console.log()
  } catch (err) {
    spinner.fail(chalk.red(`Search failed: ${(err as Error).message}`))
    process.exit(1)
  }
}
