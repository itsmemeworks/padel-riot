CREATE TABLE IF NOT EXISTS riot_wakes (
  squad TEXT NOT NULL PRIMARY KEY,
  due INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS riot_wakes_due ON riot_wakes(due);
