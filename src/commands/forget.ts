import ora from 'ora'
import chalk from 'chalk'
import { forget } from '../client.js'
import { enqueue, isNetworkError } from '../queue.js'

export async function runForget(id: string): Promise<void> {
  const spinner = ora('Deleting...').start()
  try {
    await forget(id)
    spinner.stop()
    console.log(chalk.green('✓') + chalk.bold(' Memory deleted') + chalk.dim(`  (id: ${id})`))
  } catch (err) {
    if (isNetworkError(err)) {
      enqueue('forget', { id })
      spinner.stop()
      console.log(chalk.yellow('⏳') + chalk.bold(' Queued offline') + chalk.dim('  — will sync when connected'))
    } else {
      spinner.fail(chalk.red(`Failed to delete: ${(err as Error).message}`))
      process.exit(1)
    }
  }
}
