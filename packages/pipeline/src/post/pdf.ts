import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { rel } from '../paths';

/**
 * A LinkedIn document (publishing spec, LinkedIn post spec): 1080x1350 slides as the pages of a
 * PDF, which LinkedIn shows as a swipeable carousel. Used for a carousel's Instagram slides and
 * for a LinkedIn post published `as: "document"`. The same slides give the same bytes (fixed
 * dates and producer). Never in git: it goes to Redo.
 */

/** Page size in points: one point per slide pixel. */
const PAGE = { width: 1080, height: 1350 } as const;

/** Writes `out` from the NN.jpg slides of `dir`, in order; returns the number of pages. */
export async function writeSlidesPdf(opts: {
  dir: string;
  out: string;
  title: string;
  /** The post's date, yyyy-mm-dd: the document's creation and modification date. */
  date: string;
}): Promise<number> {
  const slides = existsSync(opts.dir)
    ? readdirSync(opts.dir)
        .filter((f) => /^\d+\.jpg$/.test(f))
        .sort()
    : [];
  if (slides.length === 0) throw new Error(`No slides in ${rel(opts.dir)}`);
  const doc = await PDFDocument.create();
  for (const file of slides) {
    const jpg = await doc.embedJpg(readFileSync(path.join(opts.dir, file)));
    const page = doc.addPage([PAGE.width, PAGE.height]);
    page.drawImage(jpg, { x: 0, y: 0, width: PAGE.width, height: PAGE.height });
  }
  // Fixed metadata: pdf-lib would stamp the current time, and every run would change the bytes.
  const date = new Date(`${opts.date}T00:00:00Z`);
  doc.setTitle(opts.title);
  doc.setAuthor('Refattura');
  doc.setCreator('Refattura');
  doc.setProducer('reelkit');
  doc.setCreationDate(date);
  doc.setModificationDate(date);
  const tmp = path.join(path.dirname(opts.out), 'linkedin.tmp.pdf');
  writeFileSync(tmp, await doc.save());
  renameSync(tmp, opts.out);
  console.log(`-> ${rel(opts.out)} (${slides.length} pages)`);
  return slides.length;
}
