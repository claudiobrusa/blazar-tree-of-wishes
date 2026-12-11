# Blazar Tree of Wishes · Natale 2026

[Demo pubblica](https://blazar-tree-of-wishes-2026.blazar-gpt-1833.chatgpt.site/) · [Anteprima cartolina email](https://blazar-tree-of-wishes-2026.blazar-gpt-1833.chatgpt.site/media/cartolina-email-preview.html)

React, TypeScript, Vite e Three.js con una scena WebGL 2 originale. Fotocamere, tracker, asset 3D esterni e account cliente non sono necessari. Demo IT/EN con dati simulati in memoria. La campagna reale usa RPC PostgreSQL attraverso Supabase. L’elenco pubblico contiene esclusivamente gli auguri approvati. La scena 3D mostra fino a 48 palline su mobile e 84 su desktop, più l’eventuale pallina selezionata.

## Sviluppo e build

Node 24. Eseguire `npm ci`, `npm test` e `npm run build`. Per l'anteprima locale usare `npm run dev`. L'applicazione è in modalità demo quando le variabili Supabase sono entrambe assenti. A campagna configurata è comunque possibile provare la demo con `?demo=1`. Nessuna azione della demo raggiunge il database.

I test browser si eseguono con `npx playwright install chromium` e `npm run test:browser`. Coprono viewport Android, controlli touch, alternativa senza WebGL, tastiera, invito, moderazione tra due browser e download CSV con un PostgreSQL di collaudo.

Il font Roboto viene distribuito localmente con licenza SIL OFL. Il marchio Blazar deriva dal [logo aziendale del sito ufficiale](https://blazargroup.com/it/wp-content/uploads/2026/04/Logo2026_SfondoTrasparente_Antracite-1.svg), esportato in bianco alla risoluzione necessaria sullo sfondo scuro. Il logo rimane un marchio Blazar. Three.js è distribuito con attribuzione e licenza MIT. Le licenze sono in `public/assets/`.

## Avvio della campagna

1. Creare un progetto Supabase Free dell’organizzazione Blazar in una regione concordata con chi valida l’informativa. Applicare `supabase/migrations/202612110001_tree_of_wishes.sql` tramite SQL Editor o il CLI. Lo schema iniziale mantiene la campagna chiusa e i beneficiari disabilitati.
2. In Authentication, disabilitare le registrazioni pubbliche e creare gli account amministrativi Blazar. Assegnare ogni account esplicitamente con `insert into tree_private.admins(user_id) values ('UUID_UTENTE_AUTH');`. Le sessioni del pannello restano in memoria e si chiudono con il logout o la scadenza.
3. Copiare `.env.example` in `.env.local` e sostituire i segnaposto con Project URL e chiave **publishable**. La build include entrambi in chiaro come richiesto dal client Supabase. Chiavi segrete, service-role, credenziali di Auth e password PostgreSQL rimangono nel gestore dei segreti aziendale.
4. Completare l'informativa in `public/privacy.html` e ottenere la validazione aziendale. Confermare i beneficiari, gli importi, il budget massimo implicato dal limite degli inviti e la scadenza. La soglia iniziale proposta è 500 inviti. La chiusura proposta è il 6 gennaio 2027 alle 23:59 CET e la conservazione dei contenuti è impostata a 90 giorni.
5. Dal pannello `?admin=1`, impostare beneficiari, importi, chiusura, contatto privacy e limite di inviti. Aprire la campagna per il collaudo con un lotto dedicato in un ambiente di prova. Verificare che un secondo cliente veda l’augurio soltanto dopo l’approvazione. Provare gli inviti reali con beneficiari e impostazioni approvati.
6. Programmare il processo di conservazione con Supabase Cron, fuori dall'orario di utilizzo. Da SQL Editor, dopo aver attivato pg_cron sotto il ruolo amministrativo, eseguire `select cron.schedule('blazar-tree-retention', '15 2 * * *', 'select tree_private.purge_expired();');`. Il programma si può eseguire anche dal pannello. Verificare separatamente il periodo di conservazione di log, backup, dati amministrativi nel CRM e documentazione contabile.
7. In GitHub Pages selezionare **GitHub Actions** come origine. Impostare le due variabili pubbliche del progetto in **Settings → Secrets and variables → Actions → Variables**. Eseguire il workflow **Deploy Blazar Tree of Wishes**. È possibile pubblicare prima la demo lasciando entrambe le variabili vuote. Per `christmas.blazar.group`, aggiungere il dominio in Pages e impostare il CNAME sul DNS Blazar quando il sito GitHub Pages sarà attivo. Abilitare **Enforce HTTPS** dopo l’emissione del certificato. Verificare pagina, asset e percorso di invito attraverso l’HTTPS definitivo prima di generare i link della campagna.

## Operazioni

- **Inviti.** Il pannello genera fino a 500 link per lotto. I token hanno 256 bit casuali, risiedono nel frammento URL e vengono conservati soltanto come impronte SHA-256 nel database. L’esportazione CSV avviene dopo il salvataggio del lotto. Il pannello tiene in memoria il CSV dell’ultimo lotto finché resta aperto. Il campo facoltativo per l’ID del contatto CRM rimane nel file CSV. Conservare il CSV secondo le procedure aziendali per i link personali. Il pulsante di invio nel pannello registra lo stato del lotto dopo l’invio in HubSpot.
- **Moderazione.** Un solo augurio per invito. Consenso, lunghezze e beneficiario vengono verificati nel database. Un campo antispam intercetta gli invii automatici generici. L’invito può riaprire lo stato del proprio augurio, anche prima dell’approvazione o a campagna chiusa. La lista è pubblica dopo l’approvazione.
- **Donazioni.** Importi in unità minime intere. La tariffa e la valuta sono fissate all’invio. Il contributo viene impegnato all’approvazione. La rimozione successiva dei dati personali conserva l’impegno. Il pannello registra i versamenti con un riferimento contabile univoco. I versamenti e gli impegni sono esposti separatamente per beneficiario e valuta. Il cliente non deve pagare.
- **Cartolina.** Le immagini sono in `public/media`. Il [template HTML HubSpot](campaign/cartolina-email-hubspot.html) usa la proprietà contatto `tree_invite_url` e deve essere impiegato nella cornice email Blazar, con il footer applicabile. Verificare il link personalizzato e disabilitare la riscrittura o il tracciamento del link personale prima di qualsiasi invio. Conservare il frammento `#invite=…`. Il visual social non riporta inviti individuali. Il [copy social](campaign/social.md) è pronto per la revisione.

## Verifica delle alternative open source

| Progetto | Licenza | Osservazioni |
| --- | --- | --- |
| [SUertee](https://github.com/SUertee/3d-interactive-christmas-tree) | MIT | R3F, auguri, post-processing, gesti, audio e foto. Il repository ha una funzione Netlify e una dipendenza Neon. Gli inviti monouso, i contatori verificabili e la moderazione Blazar avrebbero richiesto adattamenti sostanziali. |
| [irem082004](https://github.com/irem082004/christmas-wish-tree) | Licenza non individuata | R3F, Supabase, foto private e capsule a tempo. Il disegno classico e la licenza non individuata hanno escluso il riuso. |
| [timotechnology](https://github.com/timotechnology/christmas-tree) | GPL-3.0 | Particelle e controlli gestuali MediaPipe con fotocamera. Il riuso del codice avrebbe richiesto il rispetto degli obblighi GPL nella distribuzione. |
| [gracetyy](https://github.com/gracetyy/christmas-tree) | MIT | Albero 3D, import fotografico e controlli gestuali. Funzioni e asset orientati all’esperienza fotografica. |
| [cconsta1](https://github.com/cconsta1/christmas-scene) | MIT | Scena invernale artistica, shader e bloom. Buon riferimento visivo. Le componenti di campagna non sono presenti. |

La scena Blazar usa Three.js direttamente, con particelle in buffer, geometrie leggere, qualità adattiva, un limite alle palline attive, riduzione delle animazioni e un poster alternativo. La valutazione delle alternative è una revisione dei repository e dei lockfile disponibili. Al controllo npm dell’11 dicembre 2026, i lockfile di SUertee e gracetyy riportavano rispettivamente 2 e 4 segnalazioni di runtime, con una critica ciascuno. I lockfile disponibili di irem082004 e cconsta1 non riportavano segnalazioni di runtime. Per timotechnology, il controllo dei pacchetti npm non copre le librerie già incluse nel repository. L’audit npm di Blazar non ha riportato vulnerabilità di runtime note. Le prestazioni degli altri progetti su telefoni fisici non sono state misurate.

## Beneficiari e fonti

- [Medacta for Life · Un dono per ogni bambino, edizione 2026](https://www.myschoolticino.ch/news-fondazione-medacta-for-life/un-dono-per-ogni-bambino-torna-liniziativa-di-natale-di-fondazione-medacta-for-life/). L’iniziativa riguarda i minori accolti nei centri educativi minorili e i minori non accompagnati assistiti nei foyer ticinesi.
- [Fondazione ABIO Italia](https://www.abio.org/). Candidata per l’Italia, soggetta alla conferma di Blazar. L’inserimento iniziale disabilitato serve alla configurazione.
