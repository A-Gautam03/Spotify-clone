require("dotenv").config();

const bcrypt = require("bcryptjs");
const { pool } = require("./pool");

const covers = {
  neon:
    "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f",
  acoustic:
    "https://images.unsplash.com/photo-1511379938547-c1f69419868d",
  hiphop:
    "https://images.unsplash.com/photo-1501386761578-eac5c94b800a",
  dance:
    "https://images.unsplash.com/photo-1506157786151-b8491531f063",
  electronic:
    "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3",
  dream:
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee"
};

const audioTracks = [
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3"
];

async function seed() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const passwordHash =
      await bcrypt.hash(
        "Password123!",
        12
      );

    const user =
      await client.query(
        `
        INSERT INTO users
        (
          name,
          email,
          password_hash
        )
        VALUES
        (
          $1,
          $2,
          $3
        )
        ON CONFLICT (email)
        DO UPDATE SET
          name = EXCLUDED.name
        RETURNING id
        `,
        [
          "Demo User",
          "demo@vibestream.dev",
          passwordHash
        ]
      );

    const artistData = [
      [
        "Nova Vale",
        "Neon pop and synthwave.",
        covers.neon
      ],
      [
        "Mira Stone",
        "Acoustic songwriter.",
        covers.acoustic
      ],
      [
        "Kairo Nine",
        "Modern hip-hop producer.",
        covers.hiphop
      ],
      [
        "Velvet Metro",
        "Dance and house music.",
        covers.dance
      ],
      [
        "Atlas Echo",
        "Cinematic electronic artist.",
        covers.electronic
      ],
      [
        "Luna Drift",
        "Dream-pop vocalist.",
        covers.dream
      ]
    ];

    const artistRows = [];

    for (const artist of artistData) {

      const result =
        await client.query(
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
          ON CONFLICT (name)
          DO UPDATE SET
            bio = EXCLUDED.bio,
            image_url = EXCLUDED.image_url
          RETURNING id,name
          `,
          artist
        );

      artistRows.push(
        result.rows[0]
      );
    }

    const artistByName =
      Object.fromEntries(
        artistRows.map(
          artist => [
            artist.name,
            artist
          ]
        )
      );

    const albumData = [
      [
        "Nova Vale",
        "Neon Afterglow",
        covers.neon,
        2026
      ],
      [
        "Mira Stone",
        "Low Lanterns",
        covers.acoustic,
        2025
      ],
      [
        "Kairo Nine",
        "Mirror Talk",
        covers.hiphop,
        2026
      ],
      [
        "Velvet Metro",
        "All Day Motion",
        covers.dance,
        2024
      ],
      [
        "Atlas Echo",
        "Sky Frequency",
        covers.electronic,
        2025
      ],
      [
        "Luna Drift",
        "Moon Signals",
        covers.dream,
        2026
      ]
    ];

    const albums = [];

    for (const album of albumData) {

      const result =
        await client.query(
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
          ON CONFLICT
          (
            artist_id,
            title
          )
          DO UPDATE SET
            cover_url = EXCLUDED.cover_url,
            release_year = EXCLUDED.release_year
          RETURNING id,title
          `,
          [
            artistByName[
              album[0]
            ].id,
            album[1],
            album[2],
            album[3]
          ]
        );

      albums.push({
        ...result.rows[0],
        artistName:
          album[0],
        coverUrl:
          album[2]
      });
    }

    const albumByTitle =
      Object.fromEntries(
        albums.map(
          album => [
            album.title,
            album
          ]
        )
      );
      const trackData = [
        ["Midnight Circuit","Nova Vale","Neon Afterglow",212,"Electronic"],
        ["Afterimage","Nova Vale","Neon Afterglow",236,"Electronic"],
        ["Signal Over Water","Nova Vale","Neon Afterglow",226,"Ambient"],
  
        ["Cedar Room","Mira Stone","Low Lanterns",184,"Acoustic"],
        ["Paper Moon Porch","Mira Stone","Low Lanterns",192,"Acoustic"],
        ["Window Light","Mira Stone","Low Lanterns",201,"Acoustic"],
  
        ["Chrome Verse","Kairo Nine","Mirror Talk",203,"Hip-Hop"],
        ["Neon Script","Kairo Nine","Mirror Talk",216,"Hip-Hop"],
        ["Silver Frames","Kairo Nine","Mirror Talk",220,"Hip-Hop"],
  
        ["Sunfloor","Velvet Metro","All Day Motion",218,"Dance"],
        ["Turnstyle","Velvet Metro","All Day Motion",206,"Dance"],
        ["Afterparty Lights","Velvet Metro","All Day Motion",214,"Dance"],
  
        ["Altitude","Atlas Echo","Sky Frequency",230,"Electronic"],
        ["Gravity Well","Atlas Echo","Sky Frequency",224,"Electronic"],
  
        ["Moon Signals","Luna Drift","Moon Signals",198,"Dream Pop"],
        ["Starlight Path","Luna Drift","Moon Signals",205,"Dream Pop"]
      ];
  
      const trackRows = [];
  
      for (const track of trackData) {
  
        const album =
          albumByTitle[
            track[2]
          ];
  
        const audioUrl =
          audioTracks[
            Math.floor(
              Math.random() *
              audioTracks.length
            )
          ];
  
        const result =
          await client.query(
            `
            INSERT INTO tracks
            (
              artist_id,
              album_id,
              title,
              duration_seconds,
              audio_url,
              cover_url,
              genre,
              play_count
            )
            VALUES
            (
              $1,$2,$3,$4,$5,$6,$7,
              FLOOR(RANDOM()*5000)::INT
            )
            ON CONFLICT
            (
              artist_id,
              title
            )
            DO UPDATE SET
              album_id = EXCLUDED.album_id,
              duration_seconds = EXCLUDED.duration_seconds,
              audio_url = EXCLUDED.audio_url,
              cover_url = EXCLUDED.cover_url,
              genre = EXCLUDED.genre
            RETURNING id,title
            `,
            [
              artistByName[
                track[1]
              ].id,
  
              album.id,
  
              track[0],
  
              track[3],
  
              audioUrl,
  
              album.coverUrl,
  
              track[4]
            ]
          );
  
        trackRows.push(
          result.rows[0]
        );
      }
  
      const playlist =
        await client.query(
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
            $1,
            $2,
            $3,
            $4,
            TRUE
          )
          ON CONFLICT
          (
            owner_id,
            name
          )
          DO UPDATE SET
            description =
            EXCLUDED.description
          RETURNING id
          `,
          [
            user.rows[0].id,
  
            "Discover Weekly",
  
            "Trending tracks curated from the VibeStream catalog.",
  
            covers.neon
          ]
        );
  
      const playlistId =
        playlist.rows[0].id;
  
      for (
        const [position, track]
        of trackRows.entries()
      ) {
  
        await client.query(
          `
          INSERT INTO playlist_tracks
          (
            playlist_id,
            track_id,
            position
          )
          VALUES
          (
            $1,
            $2,
            $3
          )
          ON CONFLICT DO NOTHING
          `,
          [
            playlistId,
            track.id,
            position
          ]
        );
      }
  
      for (
        let i = 0;
        i < 5;
        i++
      ) {
  
        await client.query(
          `
          INSERT INTO liked_tracks
          (
            user_id,
            track_id
          )
          VALUES
          (
            $1,
            $2
          )
          ON CONFLICT DO NOTHING
          `,
          [
            user.rows[0].id,
            trackRows[i].id
          ]
        );
      }
  
      const followArtists = [
        "Nova Vale",
        "Atlas Echo",
        "Luna Drift"
      ];
  
      for (
        const artistName
        of followArtists
      ) {
  
        await client.query(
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
            user.rows[0].id,
  
            artistByName[
              artistName
            ].id
          ]
        );
      }
  
      await client.query(
        "COMMIT"
      );
  
      console.log(
        "VibeStream V2 seeded successfully."
      );
  
      console.log(
        "Demo login:"
      );
  
      console.log(
        "demo@vibestream.dev"
      );
  
      console.log(
        "Password123!"
      );
  
    } catch (error) {
  
      await client.query(
        "ROLLBACK"
      );
  
      throw error;
  
    } finally {
  
      client.release();
  
      await pool.end();
    }
  }
  
  seed().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
  