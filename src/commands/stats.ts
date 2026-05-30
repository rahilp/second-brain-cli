import ora from 'ora'
import chalk from 'chalk'
import { stats } from '../client.js'

export async function runStats(): Promise<void> {
  const spinner = ora('Loading stats...').start()
  try {
    const data = await stats()
    spinner.stop()

    const topTags = Object.entries(data.tags ?? {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag, count]) => `${tag} (${count})`)
      .join('  ')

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
