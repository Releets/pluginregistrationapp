import config from '@backend/config'
import { configSchema, type ServerConfig } from '@shared/config/configSchema'
import { file } from 'bun'
import { copyFile, mkdir } from 'node:fs/promises'
import path from 'node:path'

const exampleFilePath = path.join(process.cwd(), 'config/config.example.yaml')
const activeFilePath = path.join(config.configPath, 'config.yaml')

// Share one validated configuration between request logging and the scheduled pruner.
let activeConfig: Promise<ServerConfig> | undefined
export function readServerConfig(filePath = activeFilePath) {
  if (filePath !== activeFilePath) return load(filePath)
  return (activeConfig ??= load(activeFilePath))
}
async function load(filePath: string): Promise<ServerConfig> {
  if (filePath === activeFilePath && !(await file(filePath).exists()))
    await initServerConfig()
  return configSchema.parse(Bun.YAML.parse(await file(filePath).text()))
}

async function initServerConfig(): Promise<void> {
  if (!(await file(exampleFilePath).exists())) {
    throw new Error(`Server config example missing at '${exampleFilePath}'`)
  }
  await mkdir(path.dirname(activeFilePath), { recursive: true })
  await copyFile(exampleFilePath, activeFilePath)
}
