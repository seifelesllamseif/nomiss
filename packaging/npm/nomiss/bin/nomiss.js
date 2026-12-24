#!/usr/bin/env node
const { spawnSync } = require("node:child_process")
const { dirname, join } = require("node:path")

const platform = `nomiss-${process.platform}-${process.arch}`
const binary = process.platform === "win32" ? "nomiss.exe" : "nomiss"

let path
try {
  path = join(dirname(require.resolve(`${platform}/package.json`)), binary)
} catch {
  console.error(`nomiss has no build for ${process.platform} ${process.arch}. Install it with: cargo install --git https://github.com/seifelesllamseif/nomiss`)
  process.exit(1)
}

const args = process.argv.slice(2)
// The program takes the place of this process, so no Node stays beside it. Windows and an older Node cannot do that, and wait.
if (process.platform !== "win32") process.execve?.(path, [path, ...args], process.env)
const result = spawnSync(path, args, { stdio: "inherit" })
if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}
process.exit(result.status ?? 1)
