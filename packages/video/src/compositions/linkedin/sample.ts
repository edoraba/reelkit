import type { LinkedInSlide } from '@reelkit/schema';

/** Default props of `LinkedInPost` in Studio: two images of the lab's samples. */
export const linkedinSample: LinkedInSlide[] = [
  {
    template: 'regola',
    bg: 'light',
    title: 'Il codice dipende da cosa compra il cliente',
    highlight: 'cosa compra',
    rows: [
      { code: 'TD17', text: 'Servizi da fornitori esteri, UE ed extra UE' },
      { code: 'TD18', text: 'Merce spedita in Italia da un fornitore UE' },
      { code: 'TD19', text: "Merce già in Italia, venduta da un'azienda estera" },
    ],
  },
  {
    template: 'checklist',
    kind: 'card',
    bg: 'navy',
    title: '3 domande davanti a una fattura estera',
    highlight: '3 domande',
    items: [
      "C'è l'IVA italiana in fattura?",
      'Compri un servizio o della merce?',
      "Quando l'hai ricevuta?",
    ],
  },
];
