import type { AppTone } from '@reelkit/brand';
import { createContext, useContext } from 'react';

/**
 * A month of a fictitious freelancer studio in the product scene (D-038). Suppliers are the
 * ones Refattura's guides list as needing an autofattura (SUPPLIER_GUIDES), with their VAT
 * number only where the guide has it; one fictitious EU goods supplier for a TD18 to review.
 * The buyer is invented and its P.IVA fails the checksum on purpose. Formats as in the app:
 * dd/mm/yyyy, "1.240,00", autofattura "42/AF".
 */
export interface DemoInvoice {
  file: string;
  supplier: string;
  vat?: string;
  country: string;
  number: string;
  date: string;
  amount: number;
  currency: 'EUR' | 'USD';
  td: 'TD17' | 'TD18' | 'TD19';
  /** Autofattura number once created. */
  autofattura?: string;
  /** Outcome of the review chip. */
  ready: boolean;
  /** SdI result through Fatture in Cloud. */
  sdi: 'Inviata' | 'In consegna' | 'Da inviare';
}

export interface DemoMonth {
  buyer: { name: string; piva: string; city: string };
  month: string;
  invoices: DemoInvoice[];
}

export const demoMonth: DemoMonth = {
  buyer: { name: 'Studio Rossetti', piva: '07541290013', city: 'Torino' },
  month: 'novembre 2026',
  invoices: [
    {
      file: 'meta-ads-novembre.pdf',
      supplier: 'Meta Platforms Ireland',
      vat: 'IE9692928F',
      country: 'Irlanda',
      number: 'FBADS-118204',
      date: '02/11/2026',
      // The same invoice as the hook card of TD17 (500 euro of ads, 110 of VAT).
      amount: 500,
      currency: 'EUR',
      td: 'TD17',
      autofattura: '42/AF',
      ready: true,
      sdi: 'Inviata',
    },
    {
      file: 'openai-api-1102.pdf',
      supplier: 'OpenAI',
      vat: 'IE4143435AH',
      country: 'Irlanda',
      number: 'OAI-6612-0019',
      date: '03/11/2026',
      amount: 120,
      currency: 'USD',
      td: 'TD17',
      autofattura: '43/AF',
      ready: true,
      sdi: 'Inviata',
    },
    {
      file: 'figma-inv-30219.pdf',
      supplier: 'Figma Inc.',
      country: 'Stati Uniti',
      number: '30219',
      date: '04/11/2026',
      amount: 45,
      currency: 'USD',
      td: 'TD17',
      autofattura: '44/AF',
      ready: true,
      sdi: 'Inviata',
    },
    {
      file: 'notion-novembre.pdf',
      supplier: 'Notion Labs Inc.',
      country: 'Stati Uniti',
      number: 'NTN-88213',
      date: '05/11/2026',
      amount: 96,
      currency: 'USD',
      td: 'TD17',
      autofattura: '45/AF',
      ready: true,
      sdi: 'Inviata',
    },
    {
      file: 'adobe-cc-1105.pdf',
      supplier: 'Adobe Systems Software Ireland',
      vat: 'IE6364992H',
      country: 'Irlanda',
      number: 'IE5021-77410',
      date: '05/11/2026',
      amount: 72.59,
      currency: 'EUR',
      td: 'TD17',
      autofattura: '46/AF',
      ready: true,
      sdi: 'In consegna',
    },
    {
      file: 'stripe-fees-11.pdf',
      supplier: 'Stripe Payments Europe',
      vat: 'IE3206488LH',
      country: 'Irlanda',
      number: 'STR-2026-1186',
      date: '07/11/2026',
      amount: 38.4,
      currency: 'EUR',
      td: 'TD17',
      autofattura: '47/AF',
      ready: true,
      sdi: 'Inviata',
    },
    {
      file: 'linkedin-premium.pdf',
      supplier: 'LinkedIn Ireland',
      country: 'Irlanda',
      number: 'LI-4471209',
      date: '09/11/2026',
      amount: 59.99,
      currency: 'EUR',
      td: 'TD17',
      autofattura: '48/AF',
      ready: true,
      sdi: 'Inviata',
    },
    {
      file: 'sumup-commissioni.pdf',
      supplier: 'SumUp Limited',
      vat: 'IE9813461A',
      country: 'Irlanda',
      number: 'SU-11-20931',
      date: '10/11/2026',
      amount: 21.75,
      currency: 'EUR',
      td: 'TD17',
      autofattura: '49/AF',
      ready: true,
      sdi: 'Inviata',
    },
    {
      file: 'hallstedt-ordine.pdf',
      supplier: 'Hallstedt GmbH',
      country: 'Germania',
      number: 'RE-2026-0418',
      date: '12/11/2026',
      amount: 3420,
      currency: 'EUR',
      td: 'TD18',
      ready: false,
      sdi: 'Da inviare',
    },
    {
      file: 'meta-ads-ottobre.pdf',
      supplier: 'Meta Platforms Ireland',
      vat: 'IE9692928F',
      country: 'Irlanda',
      number: 'FBADS-117530',
      date: '31/10/2026',
      amount: 860,
      currency: 'EUR',
      td: 'TD17',
      autofattura: '41/AF',
      ready: true,
      sdi: 'Inviata',
    },
    {
      file: 'openai-api-1015.pdf',
      supplier: 'OpenAI',
      vat: 'IE4143435AH',
      country: 'Irlanda',
      number: 'OAI-6458-0007',
      date: '15/10/2026',
      amount: 120,
      currency: 'USD',
      td: 'TD17',
      autofattura: '40/AF',
      ready: true,
      sdi: 'Inviata',
    },
    {
      file: 'figma-inv-29877.pdf',
      supplier: 'Figma Inc.',
      country: 'Stati Uniti',
      number: '29877',
      date: '04/10/2026',
      amount: 45,
      currency: 'USD',
      td: 'TD17',
      autofattura: '39/AF',
      ready: true,
      sdi: 'Inviata',
    },
  ],
};

const withoutMeta = demoMonth.invoices.filter((i) => !i.supplier.startsWith('Meta '));
const adLead = withoutMeta.find((i) => i.file === 'adobe-cc-1105.pdf')!;

/**
 * The month of an ad's product scene (D-059): the same month without Meta's invoices, so an ad
 * for Meta's campaigns never shows a Meta invoice, with Adobe's (EUR, TD17) as the invoice
 * under review and in the XML.
 */
export const adMonth: DemoMonth = {
  ...demoMonth,
  invoices: [adLead, ...withoutMeta.filter((i) => i !== adLead)],
};

/** The month the product scene shows: `demoMonth`, or `adMonth` inside an ad (Reel). */
export const DemoMonthContext = createContext<DemoMonth>(demoMonth);
export const useDemoMonth = (): DemoMonth => useContext(DemoMonthContext);

/** "1.240,00 €" or "120,00 USD", as the app shows amounts. */
export function money(amount: number, currency: 'EUR' | 'USD'): string {
  const n = amount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency === 'EUR' ? `${n} €` : `${n} USD`;
}

export const SDI_TONE: Record<DemoInvoice['sdi'], AppTone> = {
  Inviata: 'green',
  'In consegna': 'grey',
  'Da inviare': 'grey',
};
