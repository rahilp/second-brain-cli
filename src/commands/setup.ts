import figlet from 'figlet'
import chalk from 'chalk'
import inquirer from 'inquirer'
import ora from 'ora'
import boxen from 'boxen'
import { createInterface } from 'readline'
import { execSync } from 'child_process'
import { apiCount } from '../client.js'
import { saveConfig } from '../config.js'

function isBrainInPath(): boolean {
  try {
    execSync('which brain', { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

function banner(): void {
  const second = figlet.textSync('SECOND', { font: 'ANSI Shadow' })
  const brain = figlet.textSync('BRAIN', { font: 'ANSI Shadow' })
    .split('\n')
    .map((l) => ' '.repeat(25) + l)
    .join('\n')
  console.log(chalk.cyan(second))
  console.log(chalk.cyan(brain))
  console.log(chalk.dim('\n             Your personal AI memory — everywhere you work.\n'))
}

async function waitForEnter(message: string): Promise<void> {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  await new Promise<void>((resolve) => rl.question(message, () => { rl.close(); resolve() }))
}

export async function runSetup(): Promise<void> {
  console.clear()
  banner()

  const { deployed } = await inquirer.prompt<{ deployed: boolean }>([
    {
      type: 'confirm',
      name: 'deployed',
      message: 'Have you already deployed your Second Brain Worker?',
      default: true,
    },
  ])

  if (!deployed) {
    console.log(
      boxen(
        [
          'Deploy your Second Brain Worker in ~60 seconds:',
          '',
          '  1. Go to: https://github.com/rahilp/second-brain-cloudflare',
          '  2. Click the "Deploy to Cloudflare" button',
          '  3. Set AUTH_TOKEN to any secret string',
          '  4. Wait ~60s for provisioning to finish',
        ].join('\n'),
        { padding: 1, borderStyle: 'round', borderColor: 'cyan' }
      )
    )
    await waitForEnter('\n  Press Enter when your Worker is ready › ')
    console.log()
  }

  let workerUrl = ''
  let authToken = ''
  let connected = false

  while (!connected) {
    const answers = await inquirer.prompt<{ workerUrl: string; authToken: string }>([
      {
        type: 'input',
        name: 'workerUrl',
        message: 'Enter your Worker URL:',
        default: workerUrl || undefined,
        validate: (v: string) =>
          v.startsWith('https://') ? true : 'URL must start with https://',
      },
      {
        type: 'password',
        name: 'authToken',
        message: 'Enter your Auth Token:',
        mask: '*',
        validate: (v: string) => (v.trim().length > 0 ? true : 'Auth token cannot be empty'),
      },
    ])

    workerUrl = answers.workerUrl.replace(/\/$/, '')
    authToken = answers.authToken

    const spinner = ora('Connecting to your Second Brain...').start()
    try {
      const { count } = await apiCount(workerUrl, authToken)
      spinner.succeed(`Connected! You have ${count} ${count === 1 ? 'memory' : 'memories'} stored.`)
      connected = true

      saveConfig({ workerUrl, authToken })

      console.log(
        '\n' +
          boxen(
            [
              `✓ Connected! You have ${count} ${count === 1 ? 'memory' : 'memories'} stored.`,
              '',
              '  Try these commands:',
              '',
              '  brain remember "decided to use TypeScript for CLI"',
              '  cat notes.md | brain remember',
              '  brain recall "TypeScript decision"',
              '  brain list',
            ].join('\n'),
            { padding: 1, borderStyle: 'round', borderColor: 'green' }
          )
      )
    } catch (err) {
      spinner.fail(chalk.red(`Could not connect: ${(err as Error).message}`))
      console.log(chalk.dim('  Please check your Worker URL and Auth Token and try again.\n'))
    }
  }

  if (!isBrainInPath()) {
    console.log(
      '\n' +
        boxen(
          [
            chalk.yellow('brain is not yet available as a global command.'),
            '',
            '  Install it globally:',
            chalk.bold('    npm install -g second-brain-cf-cli'),
            '',
            '  Or link your local build for development:',
            chalk.bold('    npm link'),
          ].join('\n'),
          { padding: 1, borderStyle: 'round', borderColor: 'yellow' }
        )
    )
  }

  await waitForEnter('\n  Press Enter to start using Second Brain › ')
  console.log()
}
