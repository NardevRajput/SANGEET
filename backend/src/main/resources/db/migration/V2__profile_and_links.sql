CREATE TABLE user_preferences (
  user_id BIGINT PRIMARY KEY,
  default_volume DOUBLE NOT NULL DEFAULT 0.8,
  shuffle_default BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP NOT NULL,
  CONSTRAINT fk_pref_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
ALTER TABLE favorites ADD COLUMN artist_id VARCHAR(64);
ALTER TABLE favorites ADD COLUMN album_id VARCHAR(64);
ALTER TABLE playlist_tracks ADD COLUMN artist_id VARCHAR(64);
ALTER TABLE playlist_tracks ADD COLUMN album_id VARCHAR(64);
ALTER TABLE recently_played ADD COLUMN artist_id VARCHAR(64);
ALTER TABLE recently_played ADD COLUMN album_id VARCHAR(64);
