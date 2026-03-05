#!/usr/bin/env node
// deploy.mjs — run with: node deploy.mjs
import { execSync } from 'child_process'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const SITE_ID = '419640cc-6fc8-445d-8ee1-d9c97bbd1e3c'
const CONFIG_PATH = 'C:/Users/ianvp/AppData/Roaming/netlify/Config/config.json'

const config = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'))
const userId = config.userId
const TOKEN = config.users[userId].auth.token

console.log('Building...')
execSync('npm run build', { stdio: 'inherit' })

console.log('\nZipping dist...')
// Write _redirects for SPA routing (more reliable than netlify.toml for zip deploys)
writeFileSync('dist/_redirects', '/*    /index.html   200\n')
// Permissive headers — allows eval() for d3 and all external resources the app needs
writeFileSync('dist/_headers', `/*
  Content-Security-Policy: default-src * blob: data: 'unsafe-eval' 'unsafe-inline';
  X-Frame-Options: SAMEORIGIN
`)
execSync('powershell -Command "Compress-Archive -Path dist\\* -DestinationPath dist.zip -Force"', { stdio: 'inherit' })

console.log('Deploying to Netlify...')
const zip = readFileSync('dist.zip')

const res = await fetch(`https://api.netlify.com/api/v1/sites/${SITE_ID}/deploys`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${TOKEN}`,
    'Content-Type': 'application/zip',
  },
  body: zip,
})

const deploy = await res.json()

if (deploy.error_message) {
  console.error('Deploy failed:', deploy.error_message)
  process.exit(1)
}

console.log('\nWaiting for deploy to go live...')
let state = deploy.state
const deployId = deploy.id

while (state !== 'ready' && state !== 'error') {
  await new Promise(r => setTimeout(r, 3000))
  const check = await fetch(`https://api.netlify.com/api/v1/deploys/${deployId}`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  })
  const d = await check.json()
  state = d.state
  process.stdout.write('.')
}

execSync('del dist.zip', { stdio: 'ignore', shell: 'cmd' })

if (state === 'ready') {
  console.log('\n\n✅ Deployed! https://linguapath-app.netlify.app')
} else {
  console.error('\n❌ Deploy failed')
  process.exit(1)
}
