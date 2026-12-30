#!/usr/bin/env node
/* add-promo-music.mjs: MapKoon's own song on the promo videos.

     node scripts/add-promo-music.mjs --song=path/to/full-song.mp3      pick the 15 s, write assets/mapkoon-custom-music.mp3, put it on the videos
     node scripts/add-promo-music.mjs --song=… --at=30                  the 15 s from 0:30 instead of the loudest stretch
     node scripts/add-promo-music.mjs                                    only put assets/mapkoon-custom-music.mp3 (already cut) on the videos

   - The 15 s: the stretch of the song with the most energy (the mean loudness of each 15 s window, every 0.25 s, the first 5 s left out),
     a 0.3 s fade-in and a 0.6 s fade-out, brought to -14 LUFS (what TikTok, Reels and Shorts play at), true peak -1 dB.
   - The videos in promo-videos/ (the 4 vertical ones and the wide ones) get it as their sound, AAC 128 kb/s, in place of the silent track;
     the picture is copied as it is (no new encode). Each must stay under 15 MB. The 4 vertical ones are copied to tessynav-site/admin/media/.
   - make-promo-videos.mjs puts the same music on the videos it edits from now on. */
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARG = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([\w-]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const OUT = path.resolve(String(ARG.out || path.join(ROOT, 'promo-videos'))), SITE = path.resolve(String(ARG.site || path.join(ROOT, '..', 'tessynav-site')));
const CLIP = path.resolve(String(ARG.clip || path.join(ROOT, 'assets', 'mapkoon-custom-music.mp3'))), SECS = 15, FIN = 0.3, FOUT = 0.6, MAXMB = 15;
const TALL = ['01-montreal-3d-winter', '02-night-drive-taillights', '03-rocco-costco-arrival', '04-feature-tour-60fps'];

function ffmpeg() {
  const home = path.join(process.env.USERPROFILE || process.env.HOME || '.', '.cache', 'mapkoon-ffmpeg');
  for (const c of [process.env.FFMPEG, 'ffmpeg']) if (c && spawnSync(c, ['-version']).status === 0) return c;
  try { return createRequire(path.join(home, 'x.js'))('ffmpeg-static'); } catch (e) {}
  throw new Error('no ffmpeg: run make-promo-videos.mjs once (it fetches one), install it, or set FFMPEG');
}
const BIN = ffmpeg();
function ff(args, opt = {}) {
  const r = spawnSync(BIN, ['-hide_banner', '-loglevel', 'error', '-y', ...args], {maxBuffer: 1e9, ...opt});
  if (r.status !== 0) throw new Error('ffmpeg: ' + String(r.stderr || '').trim().split('\n').slice(-4).join(' | '));
  return r;
}
const fmt = s => Math.floor(s / 60) + ':' + (s % 60).toFixed(2).padStart(5, '0');

/* the loudest 15 s: the song as 8 kHz mono, the mean power of each 0.25 s, then the window of 15 s with the most */
function loudest(song) {
  const pcm = ff(['-i', song, '-ac', '1', '-ar', '8000', '-f', 's16le', '-']).stdout, n = pcm.length >> 1, hop = 2000;
  const pw = [];
  for (let i = 0; i + hop <= n; i += hop) { let s = 0; for (let j = 0; j < hop; j++) { const x = pcm.readInt16LE((i + j) * 2) / 32768; s += x * x; } pw.push(s / hop); }
  const dur = n / 8000, win = SECS * 4, skip = 5 * 4;
  if (pw.length < win) throw new Error('the song is shorter than ' + SECS + ' s');
  let best = Math.min(skip, pw.length - win), sum = 0, top = -1;
  for (let k = 0; k < win; k++) sum += pw[best + k];
  for (let st = best; st + win <= pw.length; st++) {
    if (st > best) sum += pw[st + win - 1] - pw[st - 1];
    if (sum > top) { top = sum; best = st; }
  }
  return {at: best / 4, dur, db: 10 * Math.log10(top / win)};
}

if (ARG.song) {
  const song = path.resolve(String(ARG.song));
  if (!fs.existsSync(song)) throw new Error('no song at ' + song);
  const L = ARG.at != null ? {at: +ARG.at} : loudest(song);
  console.log('♪ ' + path.basename(song) + (L.dur ? ' (' + fmt(L.dur) + ')' : '') + ': the 15 s from ' + fmt(L.at) + ' to ' + fmt(L.at + SECS) + (L.db ? ', ' + L.db.toFixed(1) + ' dB mean' : ''));
  fs.mkdirSync(path.dirname(CLIP), {recursive: true});
  ff(['-ss', String(L.at), '-t', String(SECS), '-i', song, '-af',
    `loudnorm=I=-14:TP=-1:LRA=11,afade=t=in:st=0:d=${FIN},afade=t=out:st=${SECS - FOUT}:d=${FOUT},atrim=duration=${SECS}`,
    '-ar', '48000', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', '-metadata', 'title=MapKoon · mapkoon.com', CLIP]);
  console.log('✓ assets/mapkoon-custom-music.mp3  ' + (fs.statSync(CLIP).size / 1e3).toFixed(0) + ' kB');
}
if (!fs.existsSync(CLIP)) throw new Error('no assets/mapkoon-custom-music.mp3: give --song=<the full song>');

let bad = 0;
for (const name of [...TALL, ...TALL.slice(0, 3).map(n => n + '-wide')]) {
  const file = path.join(OUT, name + '.mp4'), tmp = file + '.music.mp4';
  if (!fs.existsSync(file)) { if (TALL.includes(name)) { bad++; console.error('✕ no ' + path.relative(ROOT, file)); } continue; }
  try {
    ff(['-i', file, '-i', CLIP, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2',
      '-t', String(SECS), '-shortest', '-movflags', '+faststart', '-map_metadata', '0', tmp]);
    const mb = fs.statSync(tmp).size / 1e6;
    if (mb > MAXMB) { fs.rmSync(tmp, {force: true}); throw new Error(mb.toFixed(2) + ' MB, over ' + MAXMB + ' MB'); }
    fs.renameSync(tmp, file);
    console.log('✓ ' + name + '.mp4  ' + mb.toFixed(2) + ' MB');
    if (TALL.includes(name) && fs.existsSync(path.join(SITE, 'admin'))) {
      fs.mkdirSync(path.join(SITE, 'admin', 'media'), {recursive: true});
      fs.copyFileSync(file, path.join(SITE, 'admin', 'media', name + '.mp4'));
      console.log('  → MK Admin: admin/media/' + name + '.mp4');
    }
  } catch (e) { bad++; console.error('✕ ' + name + ': ' + e.message); }
}
process.exit(bad ? 1 : 0);
