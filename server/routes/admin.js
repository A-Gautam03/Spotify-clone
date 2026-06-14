const express = require("express");
const { z } = require("zod");

const { pool } = require("../db/pool");

const {
  requireAuth,
  requireAdmin
} = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth);
router.use(requireAdmin);

/* ==========================================
   CREATE ARTIST
========================================== */

router.post(
  "/artists",
  async (req, res, next) => {

    try {

      const input =
        z.object({

          name:
            z.string()
              .trim()
              .min(2)
              .max(100),

          bio:
            z.string()
              .trim()
              .max(1000)
              .default(""),

          imageUrl:
            z.string()
              .trim()
              .default("")

        }).parse(req.body);

      const result =
        await pool.query(
          `
          INSERT INTO artists
          (
            name,
            bio,
            image_url
          )
          VALUES
          (
            $1,
            $2,
            $3
          )
          RETURNING *
          `,
          [
            input.name,
            input.bio,
            input.imageUrl
          ]
        );

      res.status(201).json({
        artist:
          result.rows[0]
      });

    } catch (error) {
      next(error);
    }
  }
);

/* ==========================================
   CREATE ALBUM
========================================== */

router.post(
  "/albums",
  async (req, res, next) => {

    try {

      const input =
        z.object({

          artistId:
            z.string().uuid(),

          title:
            z.string()
              .trim()
              .min(1)
              .max(200),

          coverUrl:
            z.string()
              .trim()
              .default(""),

          releaseYear:
            z.number()
              .int()
              .optional()

        }).parse(req.body);

      const result =
        await pool.query(
          `
          INSERT INTO albums
          (
            artist_id,
            title,
            cover_url,
            release_year
          )
          VALUES
          (
            $1,
            $2,
            $3,
            $4
          )
          RETURNING *
          `,
          [
            input.artistId,
            input.title,
            input.coverUrl,
            input.releaseYear
          ]
        );

      res.status(201).json({
        album:
          result.rows[0]
      });

    } catch (error) {
      next(error);
    }
  }
);

/* ==========================================
   CREATE TRACK
========================================== */

router.post(
  "/tracks",
  async (req, res, next) => {

    try {

      const input =
        z.object({

          artistId:
            z.string().uuid(),

          albumId:
            z.string().uuid(),

          title:
            z.string()
              .trim()
              .min(1)
              .max(200),

          durationSeconds:
            z.number()
              .int()
              .positive(),

          audioUrl:
            z.string()
              .trim(),

          coverUrl:
            z.string()
              .trim()
              .default(""),

          genre:
            z.string()
              .trim()
              .default("Pop")

        }).parse(req.body);

      const result =
        await pool.query(
          `
          INSERT INTO tracks
          (
            artist_id,
            album_id,
            title,
            duration_seconds,
            audio_url,
            cover_url,
            genre
          )
          VALUES
          (
            $1,
            $2,
            $3,
            $4,
            $5,
            $6,
            $7
          )
          RETURNING *
          `,
          [
            input.artistId,
            input.albumId,
            input.title,
            input.durationSeconds,
            input.audioUrl,
            input.coverUrl,
            input.genre
          ]
        );

      res.status(201).json({
        track:
          result.rows[0]
      });

    } catch (error) {
      next(error);
    }
  }
);

/* ==========================================
   DASHBOARD DATA
========================================== */

router.get(
  "/dashboard",
  async (req, res, next) => {

    try {

      const [
        artists,
        albums,
        tracks,
        users
      ] = await Promise.all([

        pool.query(
          `
          SELECT COUNT(*)::INT
          AS count
          FROM artists
          `
        ),

        pool.query(
          `
          SELECT COUNT(*)::INT
          AS count
          FROM albums
          `
        ),

        pool.query(
          `
          SELECT COUNT(*)::INT
          AS count
          FROM tracks
          `
        ),

        pool.query(
          `
          SELECT COUNT(*)::INT
          AS count
          FROM users
          `
        )

      ]);

      res.json({

        artists:
          artists.rows[0].count,

        albums:
          albums.rows[0].count,

        tracks:
          tracks.rows[0].count,

        users:
          users.rows[0].count

      });

    } catch (error) {
      next(error);
    }
  }
);

/* ==========================================
   DELETE TRACK
========================================== */

router.delete(
  "/tracks/:id",
  async (req, res, next) => {

    try {

      await pool.query(
        `
        DELETE FROM tracks
        WHERE id=$1
        `,
        [req.params.id]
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
   DELETE ALBUM
========================================== */

router.delete(
  "/albums/:id",
  async (req, res, next) => {

    try {

      await pool.query(
        `
        DELETE FROM albums
        WHERE id=$1
        `,
        [req.params.id]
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
   DELETE ARTIST
========================================== */

router.delete(
  "/artists/:id",
  async (req, res, next) => {

    try {

      await pool.query(
        `
        DELETE FROM artists
        WHERE id=$1
        `,
        [req.params.id]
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