#!/usr/bin/env node
/**
 * Lance conjointement le backend unifié (@lovandup/api sur :4000)
 * et l'application Web (@lovandup/web sur :5173) pour le développement local multi-apps.
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function run(label, cmd, args) {
  const child = spawn(cmd, args, { cwd: root, stdio: 'inherit', env: process.env });
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${label}] arrêté avec le code ${code}`);
    }
  });
  return child;
}

console.log('[lov&Up] Compilation @lovandup/core...');
const buildCore = spawn('npm', ['run', 'build:core'], { cwd: root, stdio: 'inherit' });
buildCore.on('exit', (code) => {
  if (code !== 0) process.exit(code ?? 1);
  console.log('[lov&Up] Démarrage API (:4000) + Web (:5173)...');
  const api = run('api', 'npm', ['run', 'dev:api']);
  const web = run('web', 'npm', ['run', 'dev']);

  const shutdown = () => {
    api.kill('SIGTERM');
    web.kill('SIGTERM');
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
});
