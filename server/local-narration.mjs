import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function localNarrationProvider(env) {
  const directory = env.STEPFORGER_VOICE_DIR ??
    (env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'StepForgerNarration'));
  if (!directory) return null;
  const python = path.join(directory, 'venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  const model = path.join(directory, 'tl_PH-filipino-medium-model.onnx');
  if (![python, model, model + '.json'].every(file => existsSync(file))) return null;
  const script = fileURLToPath(new URL('./synthesize-local.py', import.meta.url));
  return text => new Promise((resolve, reject) => {
    const child = spawn(python, ['-X', 'utf8', script, model],
      { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'], signal: AbortSignal.timeout(25_000) });
    const chunks = [];
    let size = 0;
    child.stdin.on('error', reject);
    child.on('error', reject);
    child.stdout.on('data', chunk => {
      size += chunk.length;
      if (size > 1_990_000) child.kill();
      else chunks.push(chunk);
    });
    child.on('close', code => {
      if (code !== 0 || size < 256 || size % 2 || size > 1_990_000) {
        reject(new Error('Local narration failed.'));
        return;
      }
      const wave = Buffer.concat(chunks);
      if (wave.toString('ascii', 0, 4) !== 'RIFF' || !wave.subarray(44).some(byte => byte !== 0)) {
        reject(new Error('Local narration was invalid or silent.'));
        return;
      }
      resolve(wave);
    });
    child.stdin.end(text.replace(/\n/g, ' ') + '\n');
  });
}
