import ora from 'ora'
import chalk from 'chalk'
import { stats } from '../client.js'

export async function runStats(): Promise<void> {
  const spinner = ora('Loading stats...').start()
  try {
    const data = await stats()
    spinner.stop()

    const topTags = (data.top_tags ?? []).join('  ')

    console.log()
    console.log(`  Total memories:   ${chalk.bold(String(data.count))}`)
    if (topTags) {
      console.log(`  Top tags:         ${chalk.dim(topTags)}`)
    }
    console.log()
  } catch (err) {
    spinner.fail(chalk.red(`Failed to load stats: ${(err as Error).message}`))
    process.exit(1)
  }
}
