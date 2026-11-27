CREATE TABLE users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  display_name VARCHAR(80) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL,
  CONSTRAINT uq_users_email UNIQUE (email)
);
CREATE TABLE favorites (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  provider VARCHAR(30) NOT NULL, track_id VARCHAR(64) NOT NULL,
  title VARCHAR(300) NOT NULL, artist VARCHAR(300), album VARCHAR(300),
  artwork_url VARCHAR(500), duration_ms BIGINT NOT NULL DEFAULT 0, preview_url VARCHAR(500), external_url VARCHAR(500),
  created_at TIMESTAMP NOT NULL,
  CONSTRAINT fk_fav_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT uq_fav UNIQUE (user_id, provider, track_id)
);
CREATE INDEX idx_fav_user_created ON favorites(user_id, created_at);
CREATE TABLE playlists (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL, name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL, updated_at TIMESTAMP NOT NULL,
  CONSTRAINT fk_pl_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_pl_user ON playlists(user_id);
CREATE TABLE playlist_tracks (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  playlist_id BIGINT NOT NULL, sort_order INT NOT NULL,
  provider VARCHAR(30) NOT NULL, track_id VARCHAR(64) NOT NULL,
  title VARCHAR(300) NOT NULL, artist VARCHAR(300), album VARCHAR(300),
  artwork_url VARCHAR(500), duration_ms BIGINT NOT NULL DEFAULT 0, preview_url VARCHAR(500), external_url VARCHAR(500),
  added_at TIMESTAMP NOT NULL,
  CONSTRAINT fk_plt_pl FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
  CONSTRAINT uq_plt UNIQUE (playlist_id, provider, track_id)
);
CREATE INDEX idx_plt_order ON playlist_tracks(playlist_id, sort_order);
CREATE TABLE recently_played (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  provider VARCHAR(30) NOT NULL, track_id VARCHAR(64) NOT NULL,
  title VARCHAR(300) NOT NULL, artist VARCHAR(300), album VARCHAR(300),
  artwork_url VARCHAR(500), duration_ms BIGINT NOT NULL DEFAULT 0, preview_url VARCHAR(500), external_url VARCHAR(500),
  played_at TIMESTAMP NOT NULL,
  CONSTRAINT fk_rp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT uq_rp UNIQUE (user_id, provider, track_id)
);
CREATE INDEX idx_rp_user_played ON recently_played(user_id, played_at);
