// media/ (aur uske andar ke folders) ki pics, videos aur song ko website ke liye ready karta hai.
// Captions, albums aur rotation photos.json me hai. Chalane ke liye: node prepare-media.mjs
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { readdirSync, mkdirSync, rmSync, writeFileSync, existsSync, readFileSync, renameSync, statSync } from 'node:fs';
import { join, extname, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const root = dirname(fileURLToPath(import.meta.url)), src = join(root, 'media'), out = join(root, 'site', 'media');
const IMG = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.avif', '.bmp'];
const VID = ['.mp4', '.mov', '.m4v', '.webm', '.mkv', '.3gp', '.avi'];
const AUD = ['.mp3', '.m4a', '.aac', '.wav', '.ogg', '.opus', '.flac'];
const ff = (...a) => run('ffmpeg', ['-y', '-v', 'error', ...a]);
const size = async f => (await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', f])).stdout.trim().split('x').map(Number);
const fit = n => `scale='min(${n},iw)':'min(${n},ih)':force_original_aspect_ratio=decrease:force_divisible_by=2`;
const TURN = { left: 'transpose=2,', right: 'transpose=1,' };

const info = JSON.parse(readFileSync(join(root, 'photos.json'), 'utf8'));
const meta = new Map(info.albums.flatMap(a => a.items.map(i => [i.file, i])));
if (info.finale) meta.set(info.finale.file, info.finale);
const skip = new Set(info.skip || []); // duplicate files
mkdirSync(out, { recursive: true });
const keep = new Set(), done = new Map(), failed = [];
let song = null;

// already-converted files are reused, so running this again is quick
async function make(name, build) {
  keep.add(name); const to = join(out, name);
  if (existsSync(to)) return;
  const tmp = join(out, 'tmp-' + name); await build(tmp); renameSync(tmp, to);
}
async function work(rel) {
  const f = join(src, rel), name = basename(rel), ext = extname(rel).toLowerCase(), m = meta.get(name) || {}, turn = TURN[m.rotate] || '';
  const st = statSync(f), id = createHash('sha1').update([rel, st.size, st.mtimeMs, m.rotate, m.poster].join('|')).digest('hex').slice(0, 10);
  try {
    if (IMG.includes(ext)) {
      await make(`${id}.jpg`, t => ff('-i', f, '-map_metadata', '-1', '-frames:v', '1', '-vf', turn + fit(1800), '-q:v', '3', t));
      await make(`${id}-s.jpg`, t => ff('-i', join(out, `${id}.jpg`), '-frames:v', '1', '-vf', fit(900), '-q:v', '4', t));
      const [w, h] = await size(join(out, `${id}.jpg`));
      done.set(name, { type: 'photo', src: `media/${id}.jpg`, thumb: `media/${id}-s.jpg`, w, h, caption: m.caption || '' });
    } else if (VID.includes(ext)) {
      await make(`${id}.mp4`, t => ff('-i', f, '-map_metadata', '-1', '-map', '0:v:0', '-map', '0:a:0?', '-vf', turn + fit(1280) + ',format=yuv420p', '-c:v', 'libx264', '-crf', '24', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', t));
      await make(`${id}-s.jpg`, t => ff('-ss', String(m.poster || 0.6), '-i', join(out, `${id}.mp4`), '-frames:v', '1', '-q:v', '4', t));
      const [w, h] = await size(join(out, `${id}.mp4`));
      done.set(name, { type: 'video', src: `media/${id}.mp4`, thumb: `media/${id}-s.jpg`, w, h, caption: m.caption || '' });
    } else if (AUD.includes(ext) && !song) {
      song = `media/${id}.m4a`;
      await make(`${id}.m4a`, t => ff('-i', f, '-map_metadata', '-1', '-vn', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', t));
    }
  } catch (e) { failed.push(name); console.log('FAIL ', name, String(e.stderr || e.message).trim().split('\n').pop()); }
}
const queue = readdirSync(src, { recursive: true }).filter(n => statSync(join(src, n)).isFile() && !skip.has(basename(n))).sort();
await Promise.all([1, 2, 3].map(async () => { while (queue.length) await work(queue.shift()); }));

const albums = info.albums.map(a => ({ title: a.title, items: a.items.map(i => done.get(i.file)).filter(Boolean) })).filter(a => a.items.length);
const extra = [...done].filter(([n]) => !meta.has(n)).map(([, v]) => v);
while (extra.length) albums.push({ title: 'Aur bhi hai', items: extra.splice(0, 6) });
for (const f of readdirSync(out)) if (!keep.has(f)) rmSync(join(out, f));
writeFileSync(join(root, 'site', 'media.js'), `window.MEDIA = ${JSON.stringify({ albums, finale: info.finale && done.get(info.finale.file) || null, song }, null, 1)};\n`);
const all = [...done.values()], missing = [...meta.keys()].filter(n => !done.has(n));
console.log(`${all.filter(i => i.type === 'photo').length} photos, ${all.filter(i => i.type === 'video').length} videos, song: ${song ? 'yes' : 'no'}, failed: ${failed.length}, missing: ${missing.length ? missing.join(', ') : 0}`);
