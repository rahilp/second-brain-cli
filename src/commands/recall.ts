import ora from 'ora'
import chalk from 'chalk'
import { recall, type WorkspaceLayer } from '../client.js'

const NOTHING_FOUND = 'Nothing found matching that query.'

export async function runRecall(query: string, options: { limit?: string; tags?: string; workspace?: WorkspaceLayer }): Promise<void> {
  const limit = options.limit ? parseInt(options.limit, 10) : 5
  const tags = options.tags ? options.tags.split(',').map((t) => t.trim()).filter(Boolean) : []
  const workspace = options.workspace

  const spinner = ora('Searching...').start()
  try {
    const text = await recall(query, limit, tags, workspace)
    spinner.stop()
    if (!text || text.trim() === NOTHING_FOUND) {
      console.log(chalk.dim('  No memories found.'))
      return
    }
    console.log()
    console.log(text)
    console.log()
  } catch (err) {
    spinner.fail(chalk.red(`Search failed: ${(err as Error).message}`))
    process.exit(1)
  }
}
