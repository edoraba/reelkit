/**
 * Copy of the sample carousel shared by every design direction, so the directions are compared
 * on the same words. Published content stays in Italian. Facts from the supplier guides of
 * Refattura (SUPPLIER_GUIDES in @reelkit/schema) and from the sources of the Errori reel
 * (2026-12-07-errori-iva-due-volte): AWS and Google Workspace invoice with Italian VAT, Meta,
 * OpenAI and Figma need an autofattura. Invoice numbers and amounts are invented, in real formats.
 */

export const SLIDES = 6;

export interface InvoiceData {
  supplier: string;
  country: string;
  number: string;
  amount: string;
  vat: string;
}

export const INVOICES = {
  meta: {
    supplier: 'Meta Platforms Ireland',
    country: 'Ireland',
    number: 'FBADS-1126-0042',
    amount: '500,00 €',
    vat: 'Reverse charge',
  },
  openai: {
    supplier: 'OpenAI Ireland',
    country: 'Ireland',
    number: 'INV-8F2C-0011',
    amount: '22,00 €',
    vat: 'Reverse charge',
  },
  figma: {
    supplier: 'Figma, Inc.',
    country: '',
    number: 'FIG-1126-7730',
    amount: '15,00 €',
    vat: 'No VAT',
  },
  aws: {
    supplier: 'AWS EMEA SARL',
    country: 'Italia',
    number: 'IT26-0481920',
    amount: '100,00 €',
    vat: 'IVA 22%',
  },
  workspace: {
    supplier: 'Google Cloud Italy',
    country: 'Italia',
    number: '5241887309',
    amount: '46,80 €',
    vat: 'IVA 22%',
  },
} as const satisfies Record<string, InvoiceData>;

/** The six suppliers of the summary, with the verdict. */
export const SUMMARY = [
  { name: 'Meta Ads', vat: 'no', autofattura: 'TD17' },
  { name: 'OpenAI', vat: 'no', autofattura: 'TD17' },
  { name: 'Figma', vat: 'no', autofattura: 'TD17' },
  { name: 'AWS', vat: '22%', autofattura: 'no' },
  { name: 'Google Workspace', vat: '22%', autofattura: 'no' },
  { name: 'Microsoft 365', vat: '22%', autofattura: 'no' },
] as const;

export const COPY = {
  cover: { a: 'Autofattura:', b: 'sì o no?', sub: '6 fornitori che paghi ogni mese' },
  rule: {
    title: 'Prima guarda la fattura',
    one: 'Chi te la manda',
    two: "Se c'è l'IVA italiana",
  },
  meta: { title: 'Meta Ads', body: 'Arriva senza IVA: la integri tu con il TD17.' },
  more: { title: 'Anche OpenAI e Figma', body: 'Niente IVA italiana in fattura: TD17.' },
  no: {
    title: "L'IVA italiana c'è già",
    names: 'AWS, Google Workspace, Microsoft 365',
    body: 'Niente autofattura: con il TD17 la conteresti due volte.',
  },
  cta: {
    title: 'Una guida per ogni fornitore',
    site: 'refattura.it',
    save: 'Salvalo per la prossima fattura',
  },
} as const;
