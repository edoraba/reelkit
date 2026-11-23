/**
 * Foreign suppliers and their VAT treatment, copied from Refattura's supplier guides
 * (`refattura/src/content/suppliers/index.ts` at commit 0e9a7b0c, read-only source) on the
 * date below. A reel names a supplier only when the guide says it needs an autofattura;
 * recopy when Refattura updates its guides.
 */
export type VatTreatment = 'reverse-charge' | 'iva-italiana' | 'dipende';

export interface SupplierGuide {
  name: string;
  /** How the copy may name it ("Facebook" for Meta Ads). */
  aliases: string[];
  treatment: VatTreatment;
  /** Entity VAT number, only where the guide verified it. */
  vat?: string;
}

export const SUPPLIER_GUIDES: { copied: string; suppliers: SupplierGuide[] } = {
  copied: '2026-11-23',
  suppliers: [
    { name: 'Amazon Web Services', aliases: ['AWS'], treatment: 'iva-italiana' },
    { name: 'Google Workspace', aliases: ['Gmail aziendale'], treatment: 'iva-italiana' },
    { name: 'Google Ads', aliases: [], treatment: 'dipende' },
    {
      name: 'Microsoft 365 e Azure',
      aliases: ['Microsoft', 'Microsoft 365', 'Azure', 'Office 365'],
      treatment: 'iva-italiana',
    },
    {
      name: 'Meta Ads',
      aliases: ['Meta', 'Facebook', 'Instagram', 'Facebook Ads', 'Instagram Ads'],
      treatment: 'reverse-charge',
      vat: 'IE9692928F',
    },
    { name: 'OpenAI', aliases: ['ChatGPT'], treatment: 'reverse-charge', vat: 'IE4143435AH' },
    { name: 'Stripe', aliases: [], treatment: 'reverse-charge', vat: 'IE3206488LH' },
    {
      name: 'Adobe Creative Cloud',
      aliases: ['Adobe', 'Photoshop', 'Illustrator'],
      treatment: 'reverse-charge',
      vat: 'IE6364992H',
    },
    { name: 'Figma', aliases: [], treatment: 'reverse-charge' },
    { name: 'Notion', aliases: [], treatment: 'reverse-charge' },
    {
      name: 'LinkedIn',
      aliases: ['LinkedIn Ads', 'LinkedIn Premium'],
      treatment: 'reverse-charge',
    },
    { name: 'SumUp', aliases: [], treatment: 'reverse-charge', vat: 'IE9813461A' },
  ],
};

export const SUPPLIERS_NEEDING_AUTOFATTURA: { copied: string; names: string[] } = {
  copied: SUPPLIER_GUIDES.copied,
  names: SUPPLIER_GUIDES.suppliers
    .filter((s) => s.treatment === 'reverse-charge')
    .map((s) => s.name),
};

/**
 * Foreign services a freelancer pays that the guides do not cover yet: naming one in a reel
 * needs its own check of who invoices and with which VAT.
 */
export const UNCOVERED_SUPPLIERS: string[] = [
  'Canva',
  'Shopify',
  'Zoom',
  'Slack',
  'Dropbox',
  'Mailchimp',
  'GitHub',
  'Vercel',
  'Webflow',
  'Squarespace',
  'Wix',
  'Upwork',
  'Fiverr',
  'Spotify',
  'Apple',
  'TikTok',
  'Airbnb',
  'Booking',
  'Amazon',
];
