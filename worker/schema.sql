-- One row per (visitor, face) like; counts is the running total the site reads.
CREATE TABLE IF NOT EXISTS votes (voter TEXT NOT NULL, face TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (voter, face));
CREATE INDEX IF NOT EXISTS votes_face ON votes (face);
CREATE TABLE IF NOT EXISTS counts (face TEXT PRIMARY KEY, n INTEGER NOT NULL);
