import tailwind from 'bun-plugin-tailwind'
import { cp, rm } from 'node:fs/promises'

await rm('dist', { recursive: true, force: true })
const result = await Bun.build({
  entrypoints: ['src/index.ts'],
  plugins: [tailwind],
  target: 'bun',
  minify: true,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  outdir: 'dist',
})
if (!result.success)
  throw new AggregateError(result.logs, 'Production build failed')
for (const dir of ['drizzle', 'config'])
  await cp(dir, 'dist/' + dir, { recursive: true })
