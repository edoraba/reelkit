// Cover lab page (Phase 4 exploration): copies the first Instagram slide of every carousel next
// to the rendered covers and writes posts.json, the list the page lays out as a profile grid.
// Run from packages/video after the CoverLab renders (pnpm render:covers).
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

// The content folder comes from reelkit.config.json (D-060), outside the repository by default.
const root = path.resolve('../..');
const configFile = path.join(root, 'reelkit.config.json');
const contentDir = existsSync(configFile)
  ? (JSON.parse(readFileSync(configFile, 'utf8')).content?.dir ?? '../reelkit-content')
  : '../reelkit-content';
const posts = path.resolve(root, contentDir, 'posts');
const out = path.resolve('out/lab/covers');
mkdirSync(path.join(out, 'carousels'), { recursive: true });

const list = readdirSync(posts)
  .filter((id) => existsSync(path.join(posts, id, 'post.json')))
  .map((id) => JSON.parse(readFileSync(path.join(posts, id, 'post.json'), 'utf8')))
  // LinkedIn posts have no cover and no place in the Instagram grid (D-057).
  .filter((p) => p.format !== 'linkedin')
  .sort((a, b) => a.id.localeCompare(b.id));

// Reel covers are rendered in id order (src/lab/covers/content.ts): element-<n>.jpeg.
let reel = 0;
const entries = list.map((p) => {
  if (p.format === 'carousel') {
    const from = path.join(posts, p.id, 'out', 'ig', '01.jpg');
    if (existsSync(from)) copyFileSync(from, path.join(out, 'carousels', `${p.id}.jpg`));
    return { id: p.id, date: p.date, format: 'carousel', rubric: p.rubric, title: p.title };
  }
  return { id: p.id, date: p.date, format: 'reel', rubric: p.rubric, title: p.title, n: reel++ };
});

writeFileSync(path.join(out, 'posts.json'), JSON.stringify(entries, null, 2) + '\n');
copyFileSync('src/lab/covers/viewer.html', path.join(out, 'index.html'));
console.log(`cover lab: ${entries.length} posts -> ${path.relative(process.cwd(), out)}`);
