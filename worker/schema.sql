-- One row per like. A face can be liked once per network (voter) and once per device.
CREATE TABLE IF NOT EXISTS votes (voter TEXT NOT NULL, face TEXT NOT NULL, at INTEGER NOT NULL, device TEXT, PRIMARY KEY (voter, face));
CREATE INDEX IF NOT EXISTS votes_face ON votes (face);
CREATE UNIQUE INDEX IF NOT EXISTS votes_device ON votes (device, face);
CREATE TABLE IF NOT EXISTS counts (face TEXT PRIMARY KEY, n INTEGER NOT NULL, dl INTEGER NOT NULL DEFAULT 0);
-- One row per download, deduped the same way: once per face per network and per device.
CREATE TABLE IF NOT EXISTS downloads (voter TEXT NOT NULL, face TEXT NOT NULL, at INTEGER NOT NULL, device TEXT, PRIMARY KEY (voter, face));
CREATE UNIQUE INDEX IF NOT EXISTS downloads_device ON downloads (device, face);
