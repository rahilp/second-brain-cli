import ora from 'ora'
import chalk from 'chalk'
import { list } from '../client.js'
import type { Memory } from '../client.js'

function formatDate(dateStr: string): string {
  return new Date(dateStr).toISOString().slice(0, 10)
}

function formatRow(mem: Memory, index: number): string {
  const num = chalk.bold(String(index + 1).padStart(2))
  const id = chalk.dim(mem.id.slice(0, 8))
  const date = chalk.dim(formatDate(mem.created_at))
  const content = mem.content.length > 60 ? mem.content.slice(0, 57) + '...' : mem.content
  return `  ${num}  ${id}  ${content.padEnd(60)}  ${date}`
}

export async function runList(options: { limit?: string }): Promise<void> {
  const limit = options.limit ? parseInt(options.limit, 10) : 10

  const spinner = ora('Loading...').start()
  try {
    const memories = await list(limit)
    spinner.stop()
    if (!memories.length) {
      console.log(chalk.dim('  No memories yet. Try: brain remember "your first note"'))
      return
    }
    console.log()
    memories.forEach((mem: Memory, i: number) => console.log(formatRow(mem, i)))
    console.log()
  } catch (err) {
    spinner.fail(chalk.red(`Failed to list: ${(err as Error).message}`))
    process.exit(1)
  }
}
