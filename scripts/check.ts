// Keep peak memory low on development hosts and CI runners.
const checks = [
  ['eslint', '.', '--cache'],
  ['react-doctor', '.', '-y', '--verbose', '--no-score'],
  ['tsc', '--noEmit', '--pretty', 'false', '-p', 'tsconfig.json'],
  ['knip'],
  ['prettier', '-c', '.'],
]
for (const cmd of checks) {
  const result = Bun.spawn(cmd, { stdout: 'inherit', stderr: 'inherit' })
  const status = await result.exited
  if (status) process.exit(status)
}
