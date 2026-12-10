// Loads the classic-script engine (and test data) into a fresh node:vm context,
// in the same fixed order the HTML pages use, and returns the MotorLog namespace.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const ENGINE_FILES = [
  'public/js/engine/labels.js',
  'public/js/engine/references.js',
  'public/js/engine/rules.js',
  'public/js/engine/classifier.js',
  'public/js/engine/report.js'
];
export const DATA_FILE = 'public/data/test_notes.js';
export const APP_FILES = [
  'public/js/app/presets.js',
  'public/js/app/prompt.js',
  'public/js/app/workflow.js',
  'public/js/app/records.js'
];

export function loadEngine({ withData = true, withApp = withData } = {}) {
  const context = vm.createContext({});
  context.globalThis = context;
  const files = withData ? [...ENGINE_FILES, DATA_FILE] : [...ENGINE_FILES];
  if (withData && withApp) files.push(...APP_FILES);
  for (const rel of files) {
    const code = readFileSync(path.join(root, rel), 'utf8');
    vm.runInContext(code, context, { filename: rel });
  }
  return context.MotorLog;
}
