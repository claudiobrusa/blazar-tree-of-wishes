// Edizione del sito: quella pubblica (clienti e contatti) o quella riservata ai Blazariani.
// Si sceglie al momento della build con VITE_EDITION=blazariani; senza variabile resta quella pubblica.
const blazariani=import.meta.env?.VITE_EDITION==='blazariani';
export const edition=blazariani?{
  eyebrow:'Blazariani · Natale 2026',
  treeEyebrow:'Natale 2026 · Solo Blazariani',
  fromUs:'Buon Natale e felice 2027, Blazariani!',
  partySign:'Grazie a tutti i Blazariani.',
  inviteNote:'Per accendere la tua luce usa il link personale che hai ricevuto via email.',
  title:'Blazariani Tree of Wishes · Natale 2026'
}:{
  eyebrow:'Blazar Group · Christmas 2026',
  treeEyebrow:'Natale 2026',
  fromUs:'Buon Natale e felice 2027 da tutta Blazar.',
  partySign:'Grazie a tutti, da tutta Blazar.',
  inviteNote:'Per accendere la tua luce usa il link personale che hai ricevuto via email.',
  title:'Blazar Tree of Wishes · Natale 2026'
};
