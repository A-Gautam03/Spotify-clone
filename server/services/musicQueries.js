const TRACK_SELECT = `
  SELECT
    tracks.id,
    tracks.title,
    tracks.duration_seconds,
    tracks.audio_url,
    COALESCE(NULLIF(tracks.cover_url, ''), albums.cover_url) AS cover_url,
    tracks.genre,
    tracks.play_count,
    artists.id AS artist_id,
    artists.name AS artist_name,
    albums.id AS album_id,
    albums.title AS album_title
  FROM tracks
  JOIN artists ON artists.id = tracks.artist_id
  LEFT JOIN albums ON albums.id = tracks.album_id
`;

function mapTrack(row) {
  return {
    id: row.id,
    title: row.title,
    durationSeconds: row.duration_seconds,
    audioUrl: row.audio_url,
    coverUrl: row.cover_url,
    genre: row.genre,
    playCount: row.play_count,
    artist: {
      id: row.artist_id,
      name: row.artist_name
    },
    album: row.album_id
      ? {
          id: row.album_id,
          title: row.album_title
        }
      : null
  };
}

function mapPlaylist(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    coverUrl: row.cover_url,
    isPublic: row.is_public,
    ownerId: row.owner_id,
    trackCount: Number(row.track_count || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

module.exports = {
  TRACK_SELECT,
  mapTrack,
  mapPlaylist
};
