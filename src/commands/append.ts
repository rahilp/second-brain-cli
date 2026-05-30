import ora from 'ora'
import chalk from 'chalk'
import { append } from '../client.js'
import { enqueue, isNetworkError } from '../queue.js'

export async function runAppend(id: string, text: string): Promise<void> {
  const spinner = ora('Appending...').start()
  try {
    await append(id, text)
    spinner.stop()
    console.log(chalk.green('✓') + chalk.bold(' Memory updated') + chalk.dim(`  (id: ${id})`))
  } catch (err) {
    if (isNetworkError(err)) {
      enqueue('append', { id, content: text })
      spinner.stop()
      console.log(chalk.yellow('⏳') + chalk.bold(' Queued offline') + chalk.dim('  — will sync when connected'))
    } else {
      spinner.fail(chalk.red(`Failed to append: ${(err as Error).message}`))
      process.exit(1)
    }
  }
}
