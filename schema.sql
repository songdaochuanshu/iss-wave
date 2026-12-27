-- Apply once to the D1 database bound as DB. Safe to reapply.
CREATE TABLE IF NOT EXISTS wave_total (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  total INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO wave_total (id) VALUES (1);

CREATE TABLE IF NOT EXISTS wave_window (
  bucket INTEGER NOT NULL,
  fingerprint TEXT NOT NULL,
  PRIMARY KEY (bucket, fingerprint)
);

-- Only a successful insertion can advance the counter, including on concurrent requests.
CREATE TRIGGER IF NOT EXISTS count_wave AFTER INSERT ON wave_window
BEGIN
  UPDATE wave_total SET total = total + 1 WHERE id = 1;
END;
