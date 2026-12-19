export type Language = 'it' | 'en';
export const colors = {
  gold: '#ffc16a', cyan: '#66e5ff', silver: '#dce7ff', violet: '#a995ff', rose: '#ff93b9',
 emerald:'#00945e',lagoon:'#02babe',plum:'#b033a0',coral:'#ff796a',copper:'#bd5923',pearl:'#fff2cb',midnight:'#21284c'
} as const;
export type Color = keyof typeof colors;
export type Charity = {
  id: string; name: string; currency: 'CHF' | 'EUR'; amount: number;
  url?: string; logo?: string; description?: string; enabled?: boolean;
};
export type Wish = {
  id: string; name: string; company?: string; message: string; charity: string; color: Color;
  amount?: number; currency?: Charity['currency'];
  status?: 'pending' | 'approved' | 'rejected' | 'removed';
};
export type Totals = {charity: string; currency: Charity['currency']; pledged: number; paid: number};
export type Campaign = {charities: Charity[]; totals: Totals[]; count: number; wishes: Wish[]; open: boolean; privacyContact?: string; retentionDays?: number};
export type Submission = Omit<Wish, 'id' | 'status' | 'amount' | 'currency'> & { consent: boolean; website: string };

export const demoCharities: Charity[] = [
  {id: 'medacta', name: 'Fondazione Medacta for Life', currency: 'CHF', amount: 500, url: 'https://www.myschoolticino.ch/news-fondazione-medacta-for-life/un-dono-per-ogni-bambino-torna-liniziativa-di-natale-di-fondazione-medacta-for-life/', description:'Un dono per ogni bambino'},
  {id: 'italia', name: 'Beneficiario italiano · da confermare', currency: 'EUR', amount: 500}
];
export const seedWishes: Wish[] = [
  {id:'sample-1',name:'Team Blazar',message:'Che il futuro ci trovi ancora curiosi, generosi e pronti a costruire qualcosa insieme.',charity:'medacta',color:'gold'},
  {id:'sample-2',name:'Sofia',message:'Un Natale pieno di piccole gioie e di tempo da passare con chi ci fa stare bene.',charity:'italia',color:'cyan'},
  {id:'sample-3',name:'Luca',message:'Che ogni bambino possa trovare almeno un motivo in più per sorridere.',charity:'medacta',color:'silver'},
  {id:'sample-4',name:'Elena',message:'Ai nuovi inizi e alle persone che li rendono possibili.',charity:'italia',color:'violet'},
  {id:'sample-5',name:'Andrea',message:'Più tempo per ascoltarci, più idee da condividere. Buone feste!',charity:'medacta',color:'gold'},
  {id:'sample-6',name:'Marta',message:'Che la gentilezza delle feste ci accompagni tutto l’anno.',charity:'medacta',color:'cyan'},
  {id:'sample-7',name:'Giulia',message:'Un augurio di serenità e di luce a chi ne ha più bisogno.',charity:'italia',color:'silver'}
];
export const money = (minor: number, currency: Charity['currency'], language: Language) =>
  new Intl.NumberFormat(language === 'it' ? 'it-IT' : 'en-GB', {style:'currency',currency,
    currencyDisplay: currency === 'CHF' ? 'code' : 'symbol',
    minimumFractionDigits: minor % 100 ? 2 : 0, maximumFractionDigits: 2}).format(minor / 100);

export function summarizeDemo(wishes: Wish[]): Campaign {
  return {charities: demoCharities, count: wishes.length, wishes, open: true,
    totals: demoCharities.map(c => ({charity:c.id,currency:c.currency,
      pledged:wishes.filter(w => w.charity === c.id).length*c.amount,paid:0}))};
}
export function normalize(input: Submission, charities: Charity[]): Submission {
  const clean = {...input, name:input.name.trim(), company:input.company?.trim(), message:input.message.trim()};
  if (!clean.name || clean.name.length > 50 || (clean.company?.length ?? 0) > 80 ||
      !clean.message || clean.message.length > 200 || !Object.hasOwn(colors, clean.color) ||
      !charities.some(c => c.id === clean.charity) || !clean.consent || clean.website) {
    throw new Error('invalid');
  }
  return clean;
}
