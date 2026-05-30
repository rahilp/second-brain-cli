import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'

const CONFIG_DIR = join(homedir(), '.config', 'second-brain')
const CONFIG_PATH = join(CONFIG_DIR, 'config.json')

export interface Config {
  workerUrl: string
  authToken: string
}

export function configExists(): boolean {
  return existsSync(CONFIG_PATH)
}

export function loadConfig(): Config {
  const raw = readFileSync(CONFIG_PATH, 'utf-8')
  return JSON.parse(raw) as Config
}

export function saveConfig(config: Config): void {
  mkdirSync(CONFIG_DIR, { recursive: true })
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8')
}
