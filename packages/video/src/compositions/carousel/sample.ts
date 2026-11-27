import type { Carousel } from '@reelkit/schema';

/**
 * The carousel of the lab (D-048) as a `carousel.json`: the default props of the Carousel
 * compositions and the content of the first carousel post. Facts from Refattura's supplier
 * guides and the sources of the Errori reel; see the post's sources.
 */
export const sampleCarousel: Carousel = {
  postId: '2026-12-09-autofattura-si-o-no',
  slides: [
    {
      kind: 'cover',
      palette: 'notte',
      lead: 'Autofattura:',
      big: ['SÌ', 'NO?'],
      sub: '6 fornitori che paghi ogni mese',
    },
    {
      kind: 'points',
      palette: 'ghiaccio',
      title: 'Prima guarda la fattura',
      highlight: 'fattura',
      points: ['Chi te la manda', "Se c'è l'IVA italiana"],
      object: { kind: 'magnifier', text: 'IVA?' },
    },
    {
      kind: 'word',
      palette: 'blu',
      overline: 'Meta Platforms Ireland',
      title: 'Meta Ads',
      big: 'TD17',
      body: 'Arriva senza IVA e la integri tu con il TD17.',
      stamp: { word: 'SÌ', tone: 'ok' },
    },
    {
      kind: 'tags',
      palette: 'lavanda',
      title: 'Anche loro',
      tags: ['OpenAI', 'Figma'],
      body: 'Niente IVA italiana in fattura: TD17.',
      stamp: { word: 'SÌ · TD17', tone: 'ok' },
    },
    {
      kind: 'word',
      palette: 'viola',
      overline: 'AWS · Google Workspace · Microsoft 365',
      title: "L'IVA italiana c'è già",
      highlight: "c'è già",
      big: '22%',
      body: 'Niente autofattura: con il TD17 la conteresti due volte.',
      stamp: { word: 'NO', tone: 'no' },
    },
    {
      kind: 'cta',
      palette: 'azzurro',
      title: 'Una guida per ogni fornitore',
      highlight: 'ogni',
      save: 'Salvalo per la prossima fattura',
    },
  ],
};
