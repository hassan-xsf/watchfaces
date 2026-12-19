-- 2026-12-19: add the per-device limit to an existing database (schema.sql already has it).
ALTER TABLE votes ADD COLUMN device TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS votes_device ON votes (device, face);
