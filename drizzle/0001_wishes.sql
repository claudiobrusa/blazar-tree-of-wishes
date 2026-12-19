CREATE TABLE IF NOT EXISTS wishes (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 50),
  message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 200),
  color TEXT NOT NULL CHECK(color IN ('gold','cyan','silver','violet','rose','emerald','lagoon','plum','coral','copper','pearl','midnight')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
