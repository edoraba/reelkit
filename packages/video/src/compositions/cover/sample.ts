import type { CoverProps } from './Cover';

/** Default props of the Cover still in the Studio: the TD17 reel's cover. */
export const coverSample: CoverProps = {
  postId: '2026-11-24-td17-servizi-esteri',
  palette: 'blu',
  cover: {
    title: 'Meta Ads senza IVA?',
    highlight: 'senza IVA',
    stamp: { word: 'TD17', tone: 'ok' },
  },
  scene: {
    kind: 'invoice',
    supplier: 'Meta Platforms Ireland',
    country: 'Irlanda',
    number: 'FBADS-118204',
    amount: 500,
    vat: 'VAT reverse charge',
  },
  rollFrames: 45,
  year: 2026,
};
