-- Un augurio per invito: si salva solo l'impronta (SHA-256) del codice, mai il codice.
CREATE TABLE IF NOT EXISTS wish_codes (
  code_hash TEXT PRIMARY KEY NOT NULL,
  wish_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
