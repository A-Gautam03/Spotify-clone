const express = require("express");
const { pool } = require("../db/pool");
const {
  TRACK_SELECT,
  mapTrack,
  mapPlaylist
} = require("../services/musicQueries");

const router = express.Router();

/* ==========================================
   HOME
========================================== */

router.get("/home", async (req, res, next) => {
  try {

    const [
      featured,
      trending,
      playlists,
      artists
    ] = await Promise.all([

      pool.query(
        `
        ${TRACK_SELECT}
        ORDER BY
          tracks.created_at DESC
        LIMIT 12
        `
      ),

      pool.query(
        `
        ${TRACK_SELECT}
        ORDER BY
          tracks.play_count DESC,
          tracks.created_at DESC
        LIMIT 12
        `
      ),

      pool.query(
        `
        SELECT
          playlists.*,
          COUNT(
            playlist_tracks.track_id
          ) AS track_count

        FROM playlists

        LEFT JOIN playlist_tracks
        ON playlist_tracks.playlist_id =
           playlists.id

        WHERE playlists.is_public = TRUE

        GROUP BY playlists.id

        ORDER BY playlists.created_at DESC

        LIMIT 8
        `
      ),

      pool.query(
        `
        SELECT
          id,
          name,
          bio,
          image_url

        FROM artists

        ORDER BY name

        LIMIT 8
        `
      )

    ]);

    return res.json({
      featuredTracks:
        featured.rows.map(mapTrack),

      trendingTracks:
        trending.rows.map(mapTrack),

      publicPlaylists:
        playlists.rows.map(mapPlaylist),

      artists:
        artists.rows
    });

  } catch (error) {
    next(error);
  }
});

/* ==========================================
   ALL TRACKS
========================================== */

router.get("/tracks", async (req, res, next) => {
  try {

    const {
      genre = "",
      limit = "50"
    } = req.query;

    const params = [];

    let where = "";

    if (genre) {

      params.push(genre);

      where =
        "WHERE LOWER(tracks.genre)=LOWER($1)";
    }

    params.push(
      Math.min(
        Number(limit) || 50,
        100
      )
    );

    const result =
      await pool.query(
        `
        ${TRACK_SELECT}
        ${where}
        ORDER BY
          tracks.created_at DESC
        LIMIT $${params.length}
        `,
        params
      );

    res.json({
      tracks:
        result.rows.map(mapTrack)
    });

  } catch (error) {
    next(error);
  }
});

/* ==========================================
   SEARCH
========================================== */

router.get("/search", async (req, res, next) => {

  try {

    const q =
      String(
        req.query.q || ""
      ).trim();

    if (!q) {

      return res.json({
        tracks: [],
        artists: [],
        albums: [],
        playlists: []
      });
    }

    const like = `%${q}%`;

    const [
      tracks,
      artists,
      albums,
      playlists
    ] = await Promise.all([

      pool.query(
        `
        ${TRACK_SELECT}

        WHERE
          tracks.title ILIKE $1
          OR tracks.genre ILIKE $1
          OR artists.name ILIKE $1
          OR albums.title ILIKE $1

        ORDER BY
          tracks.play_count DESC

        LIMIT 20
        `,
        [like]
      ),

      pool.query(
        `
        SELECT
          id,
          name,
          bio,
          image_url

        FROM artists

        WHERE
          name ILIKE $1
          OR bio ILIKE $1

        ORDER BY name

        LIMIT 20
        `,
        [like]
      ),

      pool.query(
        `
        SELECT
          albums.id,
          albums.title,
          albums.cover_url,
          albums.release_year,
          artists.name
          AS artist_name

        FROM albums

        JOIN artists
        ON artists.id =
           albums.artist_id

        WHERE
          albums.title ILIKE $1
          OR artists.name ILIKE $1

        ORDER BY albums.title

        LIMIT 20
        `,
        [like]
      ),

      pool.query(
        `
        SELECT
          playlists.*,
          COUNT(
            playlist_tracks.track_id
          ) AS track_count

        FROM playlists

        LEFT JOIN playlist_tracks
        ON playlist_tracks.playlist_id =
           playlists.id

        WHERE
          playlists.is_public = TRUE
          AND playlists.name ILIKE $1

        GROUP BY playlists.id

        LIMIT 20
        `,
        [like]
      )

    ]);

    res.json({

      tracks:
        tracks.rows.map(mapTrack),

      artists:
        artists.rows,

      albums:
        albums.rows,

      playlists:
        playlists.rows.map(
          mapPlaylist
        )
    });

  } catch (error) {
    next(error);
  }
});

/* ==========================================
   ARTIST PAGE
========================================== */

router.get(
  "/artists/:id",
  async (req, res, next) => {

    try {

      const artist =
        await pool.query(
          `
          SELECT *
          FROM artists
          WHERE id=$1
          `,
          [req.params.id]
        );

      if (
        !artist.rowCount
      ) {

        return res
          .status(404)
          .json({
            error:
              "Artist not found"
          });
      }

      const tracks =
        await pool.query(
          `
          ${TRACK_SELECT}

          WHERE artists.id=$1

          ORDER BY
            tracks.play_count DESC
          `,
          [req.params.id]
        );

      res.json({

        artist:
          artist.rows[0],

        tracks:
          tracks.rows.map(
            mapTrack
          )
      });

    } catch (error) {
      next(error);
    }
  }
);

/* ==========================================
   PLAY TRACK
========================================== */

router.post(
  "/tracks/:id/play",
  async (req, res, next) => {

    try {

      const result =
        await pool.query(
          `
          UPDATE tracks

          SET play_count =
              play_count + 1

          WHERE id = $1

          RETURNING
            id,
            play_count
          `,
          [req.params.id]
        );

      if (
        !result.rowCount
      ) {

        return res
          .status(404)
          .json({
            error:
              "Track not found"
          });
      }

      res.json({
        track:
          result.rows[0]
      });

    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;