// Generate separate Wrangler bundles. Remote inference is absent by default.
import { mkdir, cp, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
const domain = process.env.PM_WORKERS_SUBDOMAIN
const publish = process.argv.includes('--publish')
const free = process.env.PM_WORKERS_FREE === 'confirmed'
const inference = free && process.env.PM_ENABLE_AI === 'yes'
if (publish && (!domain || !free))
  throw Error('Publishing requires a verified Workers Free account and its workers.dev subdomain.')
if (domain && !/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/.test(domain))
  throw Error('Expected the workers.dev subdomain only.')
const suffix = (domain || 'dry-run') + '.workers.dev'
const names = { caller: 'peermend', peer: 'peermend-peer' }
const dir = '.wrangler/peermend'
await mkdir(dir + '/partner', { recursive: true })
await cp('dist/runtime', dir + '/partner/runtime', { recursive: true })
await cp('dist/notices', dir + '/partner/notices', { recursive: true })
for (const role of ['peer', 'caller']) {
  const config = {
    name: names[role],
    compatibility_date: '2026-11-01',
    main: '../../services/worker.mjs',
    workers_dev: true,
    preview_urls: false,
    assets: {
      directory: role === 'caller' ? '../../dist' : './partner',
      binding: 'ASSETS',
      run_worker_first:
        role === 'peer'
          ? true
          : ['/api/*', '/lab/*', '/agent-manifest.json', '/links.json', '/peermend.network.json'],
    },
    vars: {
      ROLE: role,
      CALLER: 'https://' + names.caller + '.' + suffix,
      PEER: 'https://' + names.peer + '.' + suffix,
      FREE_AI: inference && role === 'caller' ? 'verified' : 'off',
    },
    ...(role === 'caller' && inference ? { ai: { binding: 'AI' } } : {}),
  }
  const path = dir + '/' + role + '.json'
  await writeFile(path, JSON.stringify(config, null, 2))
  const result = spawnSync(
    process.execPath,
    [
      resolve('node_modules/wrangler/bin/wrangler.js'),
      'deploy',
      '--config',
      path,
      ...(publish ? [] : ['--dry-run', '--outdir', dir + '/out-' + role]),
    ],
    {
      stdio: 'inherit',
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_CHECK_FOR_UPDATE: 'false' },
    },
  )
  if (result.status !== 0) process.exit(result.status || 1)
}
