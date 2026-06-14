const express = require("express");
const { z } = require("zod");

const { pool } = require("../db/pool");

const {
  requireAuth
} = require("../middleware/auth");

const {
  TRACK_SELECT,
  mapTrack,
  mapPlaylist
} = require("../services/musicQueries");

const router = express.Router();

router.use(requireAuth);

/* ==========================================
   VALIDATION
========================================== */

const playlistSchema =
  z.object({

    name:
      z.string()
        .trim()
        .min(1)
        .max(100),

    description:
      z.string()
        .trim()
        .max(300)
        .optional()
        .default(""),

    coverUrl:
      z.string()
        .trim()
        .optional()
        .default(""),

    isPublic:
      z.boolean()
        .optional()
        .default(false)

  });

/* ==========================================
   LIBRARY HOME
========================================== */

router.get(
  "/",
  async (req, res, next) => {

    try {

      const [
        playlists,
        liked,
        follows
      ] = await Promise.all([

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

          WHERE playlists.owner_id = $1

          GROUP BY playlists.id

          ORDER BY
            playlists.updated_at DESC
          `,
          [req.user.id]
        ),

        pool.query(
          `
          ${TRACK_SELECT}

          JOIN liked_tracks
          ON liked_tracks.track_id =
             tracks.id

          WHERE liked_tracks.user_id = $1

          ORDER BY
            liked_tracks.created_at DESC
          `,
          [req.user.id]
        ),

        pool.query(
          `
          SELECT
            artists.*

          FROM follows

          JOIN artists
          ON artists.id =
             follows.artist_id

          WHERE follows.user_id = $1

          ORDER BY
            artists.name
          `,
          [req.user.id]
        )

      ]);

      res.json({

        playlists:
          playlists.rows.map(
            mapPlaylist
          ),

        likedTracks:
          liked.rows.map(
            mapTrack
          ),

        followedArtists:
          follows.rows
      });

    } catch (error) {
      next(error);
    }
  }
);

/* ==========================================
   PLAYLIST CREATE
========================================== */

router.post(
  "/playlists",
  async (req, res, next) => {

    try {

      const input =
        playlistSchema.parse(
          req.body
        );

      const result =
        await pool.query(
          `
          INSERT INTO playlists
          (
            owner_id,
            name,
            description,
            cover_url,
            is_public
          )
          VALUES
          (
            $1,$2,$3,$4,$5
          )
          RETURNING *,
          0 AS track_count
          `,
          [
            req.user.id,
            input.name,
            input.description,
            input.coverUrl,
            input.isPublic
          ]
        );

      res.status(201).json({

        playlist:
          mapPlaylist(
            result.rows[0]
          )

      });

    } catch (error) {
      next(error);
    }
  }
);

/* ==========================================
   PLAYLIST DETAILS
========================================== */

router.get(
  "/playlists/:id",
  async (req, res, next) => {

    try {

      const playlist =
        await pool.query(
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

          WHERE playlists.id = $1

          GROUP BY playlists.id
          `,
          [req.params.id]
        );

      if (
        !playlist.rowCount
      ) {

        return res
          .status(404)
          .json({
            error:
              "Playlist not found"
          });
      }

      const tracks =
        await pool.query(
          `
          ${TRACK_SELECT}

          JOIN playlist_tracks
          ON playlist_tracks.track_id =
             tracks.id

          WHERE playlist_tracks.playlist_id=$1

          ORDER BY
            playlist_tracks.position
          `,
          [req.params.id]
        );

      res.json({

        playlist:
          mapPlaylist(
            playlist.rows[0]
          ),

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
   ADD TRACK TO PLAYLIST
========================================== */

router.post(
  "/playlists/:id/tracks",
  async (req, res, next) => {

    try {

      const input =
        z.object({
          trackId:
            z.string().uuid()
        }).parse(req.body);

      await pool.query(
        `
        INSERT INTO
        playlist_tracks
        (
          playlist_id,
          track_id,
          position
        )
        VALUES
        (
          $1,
          $2,
          COALESCE(
            (
             SELECT
             MAX(position)+1
             FROM playlist_tracks
             WHERE playlist_id=$1
            ),
            0
          )
        )
        ON CONFLICT DO NOTHING
        `,
        [
          req.params.id,
          input.trackId
        ]
      );

      res.status(201).json({
        ok: true
      });

    } catch (error) {
      next(error);
    }
  }
);

/* ==========================================
   REMOVE TRACK
========================================== */

router.delete(
  "/playlists/:id/tracks/:trackId",
  async (req, res, next) => {

    try {

      await pool.query(
        `
        DELETE FROM playlist_tracks

        WHERE playlist_id=$1
        AND track_id=$2
        `,
        [
          req.params.id,
          req.params.trackId
        ]
      );

      res.json({
        ok: true
      });

    } catch (error) {
      next(error);
    }
  }
);

/* ==========================================
   LIKE TRACK
========================================== */

router.post(
  "/likes/:trackId",
  async (req, res, next) => {

    try {

      await pool.query(
        `
        INSERT INTO liked_tracks
        (
          user_id,
          track_id
        )
        VALUES
        (
          $1,$2
        )
        ON CONFLICT DO NOTHING
        `,
        [
          req.user.id,
          req.params.trackId
        ]
      );

      res.status(201).json({
        ok: true
      });

    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/likes/:trackId",
  async (req, res, next) => {

    try {

      await pool.query(
        `
        DELETE FROM liked_tracks

        WHERE user_id=$1
        AND track_id=$2
        `,
        [
          req.user.id,
          req.params.trackId
        ]
      );

      res.json({
        ok: true
      });

    } catch (error) {
      next(error);
    }
  }
);

/* ==========================================
   FOLLOW ARTIST
========================================== */

router.post(
  "/follow/:artistId",
  async (req, res, next) => {

    try {

      await pool.query(
        `
        INSERT INTO follows
        (
          user_id,
          artist_id
        )
        VALUES
        (
          $1,
          $2
        )
        ON CONFLICT DO NOTHING
        `,
        [
          req.user.id,
          req.params.artistId
        ]
      );

      res.status(201).json({
        ok: true
      });

    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/follow/:artistId",
  async (req, res, next) => {

    try {

      await pool.query(
        `
        DELETE FROM follows

        WHERE user_id=$1
        AND artist_id=$2
        `,
        [
          req.user.id,
          req.params.artistId
        ]
      );

      res.json({
        ok: true
      });

    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;