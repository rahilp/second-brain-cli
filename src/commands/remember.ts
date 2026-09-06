import ora from 'ora'
import chalk from 'chalk'
import { remember, type WorkspaceLayer } from '../client.js'
import { enqueue, isNetworkError } from '../queue.js'

function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    let data = ''
    process.stdin.setEncoding('utf-8')
    process.stdin.on('data', (chunk: string) => { data += chunk })
    process.stdin.on('end', () => resolve(data.trim()))
  })
}

export async function runRemember(text: string | undefined, options: { tags?: string; workspace?: WorkspaceLayer }): Promise<void> {
  const tags = options.tags ? options.tags.split(',').map((t) => t.trim()).filter(Boolean) : []
  const workspace = options.workspace

  let content = text ?? ''

  if (!content) {
    const isTTY = process.stdin.isTTY
    if (isTTY) {
      console.error(chalk.red('Provide text or pipe content: brain remember "note" or cat file | brain remember'))
      process.exit(1)
    }
    content = await readStdin()
  }

  if (!content) {
    console.error(chalk.red('No content to save.'))
    process.exit(1)
  }

  const spinner = ora('Saving...').start()
  try {
    const result = await remember(content, tags, workspace)
    spinner.stop()
    if (!result.ok && result.duplicate) {
      console.log(chalk.yellow('⚠') + chalk.bold(' Duplicate detected') + chalk.dim(`  (matched: ${result.matchId})`))
    } else {
      console.log(chalk.green('✓') + chalk.bold(' Memory saved') + (result.id ? chalk.dim(`  (id: ${result.id})`) : ''))
    }
  } catch (err) {
    if (isNetworkError(err)) {
      enqueue('remember', { content, tags, workspace })
      spinner.stop()
      console.log(chalk.yellow('⏳') + chalk.bold(' Saved offline') + chalk.dim('  — will sync when connected'))
    } else {
      spinner.fail(chalk.red(`Failed to save: ${(err as Error).message}`))
      process.exit(1)
    }
  }
}
