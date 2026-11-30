import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { rel } from '../paths';
import { loadPostJson, postPaths } from './post';

/**
 * The LinkedIn document of a carousel (spec docs/superpowers/specs/2026-11-30-publishing-design.md):
 * the Instagram slides (1080x1350) as the pages of a PDF, which LinkedIn shows as a swipeable
 * carousel. The same slides give the same bytes (fixed dates and producer). Not in git: it goes
 * to Redo.
 */

/** Page size in points: one point per slide pixel. */
const PAGE = { width: 1080, height: 1350 } as const;

/** Writes out/linkedin.pdf from out/ig/NN.jpg, in order. */
export async function writeLinkedinPdf(id: string): Promise<void> {
  const p = postPaths(id);
  const post = loadPostJson(id);
  const slides = existsSync(p.igDir)
    ? readdirSync(p.igDir)
        .filter((f) => /^\d+\.jpg$/.test(f))
        .sort()
    : [];
  if (slides.length === 0) throw new Error(`No Instagram slides in ${rel(p.igDir)}`);
  const doc = await PDFDocument.create();
  for (const file of slides) {
    const jpg = await doc.embedJpg(readFileSync(path.join(p.igDir, file)));
    const page = doc.addPage([PAGE.width, PAGE.height]);
    page.drawImage(jpg, { x: 0, y: 0, width: PAGE.width, height: PAGE.height });
  }
  // Fixed metadata: pdf-lib would stamp the current time, and every run would change the bytes.
  const date = new Date(`${post.date}T00:00:00Z`);
  doc.setTitle(post.title);
  doc.setAuthor('Refattura');
  doc.setCreator('Refattura');
  doc.setProducer('reelkit');
  doc.setCreationDate(date);
  doc.setModificationDate(date);
  const tmp = path.join(path.dirname(p.linkedinPdf), 'linkedin.tmp.pdf');
  writeFileSync(tmp, await doc.save());
  renameSync(tmp, p.linkedinPdf);
  console.log(`-> ${rel(p.linkedinPdf)} (${slides.length} pages)`);
}
