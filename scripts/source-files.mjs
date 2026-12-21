import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

/** Every React/JavaScript source file under src/, as forward-slash paths. */
export async function listSourceFiles(directory = 'src') {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await listSourceFiles(file));
    else if (/\.(jsx?|mjs)$/.test(entry.name)) files.push(file.replaceAll('\\', '/'));
  }
  return files.sort();
}

/** Concatenated text of the browser application, for reference scans. */
export async function readSourceText() {
  const files = await listSourceFiles();
  return (await Promise.all(files.map(file => readFile(file, 'utf8')))).join('\n');
}
