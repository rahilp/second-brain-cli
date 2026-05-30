import ora from 'ora'
import chalk from 'chalk'
import { append } from '../client.js'

export async function runAppend(id: string, text: string): Promise<void> {
  const spinner = ora('Appending...').start()
  try {
    await append(id, text)
    spinner.stop()
    console.log(chalk.green('✓') + chalk.bold(' Memory updated') + chalk.dim(`  (id: ${id})`))
  } catch (err) {
    spinner.fail(chalk.red(`Failed to append: ${(err as Error).message}`))
    process.exit(1)
  }
}
