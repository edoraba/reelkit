// LinkedIn creative lab page (2026-11-30): pairs every creative of content.json with its
// rendered images (frame n = n-th image in order) and writes the page that shows them as posts
// in a LinkedIn feed. Run from packages/video after the LinkedInLab render (pnpm render:linkedin).
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const out = path.resolve('out/lab/linkedin');
const { creatives } = JSON.parse(readFileSync('src/lab/linkedin/content.json', 'utf8'));

let frame = 0;
const posts = creatives.map((c) => ({
  id: c.id,
  template: c.slides[0].template,
  audience: c.audience,
  post: c.post,
  images: c.slides.map(() => `frames/element-${String(frame++).padStart(2, '0')}.jpeg`),
}));

writeFileSync(path.join(out, 'posts.json'), JSON.stringify(posts, null, 2) + '\n');
copyFileSync('src/lab/linkedin/viewer.html', path.join(out, 'index.html'));
copyFileSync('../../assets/brand/logo.svg', path.join(out, 'logo.svg'));
console.log(
  `linkedin lab: ${posts.length} posts, ${frame} images -> ${path.relative(process.cwd(), out)}`,
);
