import { spawn } from 'node:child_process';
import path from 'node:path';

export interface RunProjectOptions {
  cwd: string;
  project: string;
  include?: string[];
  namePattern?: string;
  env?: NodeJS.ProcessEnv;
}

function resolveRstestBinary(cwd: string): string {
  return path.resolve(cwd, '../../node_modules/.bin/rstest');
}

export async function runRstestProject(options: RunProjectOptions): Promise<number> {
  const args = ['--config', 'rstest.config.ts', '--project', options.project];

  for (const pattern of options.include ?? []) {
    args.push('--include', pattern);
  }

  if (options.namePattern) {
    args.push('--testNamePattern', options.namePattern);
  }

  const rstestBinary = resolveRstestBinary(options.cwd);

  return new Promise((resolve, reject) => {
    const child = spawn(rstestBinary, args, {
      cwd: options.cwd,
      env: {
        ...process.env,
        ...options.env,
      },
      stdio: 'inherit',
    });

    child.on('error', reject);
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

