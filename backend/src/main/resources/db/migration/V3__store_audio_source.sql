-- Preserve full JioSaavn/Audius stream URLs in favorites, playlists and history.
ALTER TABLE favorites ADD COLUMN audio_src VARCHAR(1000);
ALTER TABLE playlist_tracks ADD COLUMN audio_src VARCHAR(1000);
ALTER TABLE recently_played ADD COLUMN audio_src VARCHAR(1000);
