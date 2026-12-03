import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const [packageName, binaryName, ...args] = process.argv.slice(2)

if (!packageName || !binaryName) {
  console.error('Usage: run-cli.mjs <package> <binary> [arguments...]')
  process.exit(1)
}

const packageRoot = resolve('node_modules', packageName)
const manifestPath = join(packageRoot, 'package.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const binary =
  typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.[binaryName]

if (typeof binary !== 'string') {
  console.error(`Binary "${binaryName}" was not found in package "${packageName}".`)
  process.exit(1)
}

const cliPath = resolve(dirname(manifestPath), binary)
const cliArgs = [...args]

if (
  packageName === 'next' &&
  (args[0] === 'dev' || args[0] === 'start')
) {
  if (!cliArgs.includes('--port')) {
    cliArgs.push('--port', process.env.PORT || '3000')
  }
  if (args[0] === 'dev' && !cliArgs.includes('--hostname')) {
    cliArgs.push('--hostname', process.env.FIGMA_DEV_SERVER_HOST || '0.0.0.0')
  }
}

const nodeOptions = [process.env.NODE_OPTIONS, '--no-deprecation']
  .filter(Boolean)
  .join(' ')

const child = spawn(process.execPath, [cliPath, ...cliArgs], {
  env: { ...process.env, NODE_OPTIONS: nodeOptions },
  stdio: 'inherit',
})
let spawnFailed = false

child.on('error', (error) => {
  spawnFailed = true
  console.error(`Unable to start ${packageName}:`, error)
  process.exitCode = 1
})

child.on('close', (code, signal) => {
  process.exitCode = code ?? (signal || spawnFailed ? 1 : 0)
})
