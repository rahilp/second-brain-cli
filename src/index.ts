#!/usr/bin/env node
import { Command } from 'commander'
import chalk from 'chalk'
import { configExists } from './config.js'
import { runSetup } from './commands/setup.js'
import { runRemember } from './commands/remember.js'
import { runRecall } from './commands/recall.js'
import { runList } from './commands/list.js'
import { runAppend } from './commands/append.js'
import { runForget } from './commands/forget.js'
import { runStats } from './commands/stats.js'
import { peek, dequeue, isNetworkError } from './queue.js'
import { remember, append, forget, isWorkspaceLayer, type WorkspaceLayer } from './client.js'

async function syncQueue(): Promise<void> {
  const items = peek()
  if (!items.length) return

  let synced = 0
  for (const item of items) {
    try {
      if (item.type === 'remember') {
        const p = item.payload as { content: string; tags: string[]; workspace?: WorkspaceLayer }
        await remember(p.content, p.tags, p.workspace)
      } else if (item.type === 'append') {
        const p = item.payload as { id: string; content: string }
        await append(p.id, p.content)
      } else if (item.type === 'forget') {
        const p = item.payload as { id: string }
        await forget(p.id)
      }
      dequeue(item.id)
      synced++
    } catch (err) {
      if (isNetworkError(err)) break
      dequeue(item.id)
    }
  }

  if (synced > 0) {
    console.log(chalk.green(`✓ Synced ${synced} offline ${synced === 1 ? 'item' : 'items'}\n`))
  }
}

async function ensureConfig(): Promise<void> {
  if (!configExists()) {
    await runSetup()
  }
}

function workspaceOption(value: string | undefined): WorkspaceLayer | undefined {
  if (!value) return undefined
  if (!isWorkspaceLayer(value)) {
    console.error(chalk.red(`Invalid --workspace "${value}". Use "personal" or "company".`))
    process.exit(1)
  }
  return value
}

const program = new Command()

program
  .name('brain')
  .description('Second Brain CLI — your AI memory layer')
  .version('0.1.0')

program
  .command('setup')
  .description('Run the interactive first-time setup wizard')
  .action(async () => {
    await runSetup()
  })

program
  .command('remember [text]')
  .description('Save a memory (reads stdin if no text provided)')
  .option('-t, --tags <tags>', 'Comma-separated tags, e.g. work,decisions')
  .option('-w, --workspace <layer>', 'Target layer: "personal" or "company" (shared team layer)')
  .action(async (text: string | undefined, options: { tags?: string; workspace?: string }) => {
    await ensureConfig()
    await syncQueue()
    await runRemember(text, { tags: options.tags, workspace: workspaceOption(options.workspace) })
  })

program
  .command('recall <query>')
  .description('Search your memories semantically')
  .option('-l, --limit <n>', 'Number of results', '5')
  .option('-t, --tags <tags>', 'Filter by tags, e.g. work,decisions')
  .option('-w, --workspace <layer>', 'Restrict search to one layer: "personal" or "company"')
  .action(async (query: string, options: { limit?: string; tags?: string; workspace?: string }) => {
    await ensureConfig()
    await syncQueue()
    await runRecall(query, { limit: options.limit, tags: options.tags, workspace: workspaceOption(options.workspace) })
  })

program
  .command('list')
  .description('List recent memories')
  .option('-l, --limit <n>', 'Number of results', '10')
  .option('-w, --workspace <layer>', 'Restrict listing to one layer: "personal" or "company"')
  .action(async (options: { limit?: string; workspace?: string }) => {
    await ensureConfig()
    await syncQueue()
    await runList({ limit: options.limit, workspace: workspaceOption(options.workspace) })
  })

program
  .command('append <id> <text>')
  .description('Append text to an existing memory')
  .action(async (id: string, text: string) => {
    await ensureConfig()
    await syncQueue()
    await runAppend(id, text)
  })

program
  .command('forget <id>')
  .description('Delete a memory by id')
  .action(async (id: string) => {
    await ensureConfig()
    await syncQueue()
    await runForget(id)
  })

program
  .command('stats')
  .description('Show memory count and top tags')
  .action(async () => {
    await ensureConfig()
    await syncQueue()
    await runStats()
  })

program.parse()
