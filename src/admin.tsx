export default function Admin({configured}: {configured:boolean}) {
  return <main className="frame admin"><h1>Amministrazione</h1><p>{configured?'Pannello in preparazione.':'Campagna attiva solo in modalità demo.'}</p></main>;
}
