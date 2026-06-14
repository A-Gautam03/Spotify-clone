const api = {
  async request(path, options = {}) {
    const token = localStorage.getItem("vibestream_token");

    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(path, {
      ...options,
      headers
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || "Request failed");
    }

    return data;
  },

  get(path) {
    return this.request(path);
  },

  post(path, body) {
    return this.request(path, {
      method: "POST",
      body: JSON.stringify(body || {})
    });
  },

  delete(path) {
    return this.request(path, {
      method: "DELETE"
    });
  }
};

const state = {
  mode: "register",

  user: null,

  home: {
    featuredTracks: [],
    trendingTracks: [],
    publicPlaylists: []
  },

  library: {
    playlists: [],
    likedTracks: [],
    recentlyPlayed: []
  },

  search: {
    tracks: [],
    artists: [],
    albums: [],
    playlists: []
  },

  queue: [],

  currentIndex: 0,

  isPlaying: false,

  currentPlaylist: null,

  currentPlaylistTracks: [],

  loading: false
};

const els = {
  authScreen: document.querySelector("#authScreen"),
  appShell: document.querySelector("#appShell"),

  authForm: document.querySelector("#authForm"),
  authStatus: document.querySelector("#authStatus"),

  authSubmit: document.querySelector("#authSubmit"),
  toggleAuth: document.querySelector("#toggleAuth"),
  demoLogin: document.querySelector("#demoLogin"),

  nameInput: document.querySelector("#nameInput"),
  emailInput: document.querySelector("#emailInput"),
  passwordInput: document.querySelector("#passwordInput"),

  profileName: document.querySelector("#profileName"),
  profileInitial: document.querySelector("#profileInitial"),

  logoutButton: document.querySelector("#logoutButton"),

  searchInput: document.querySelector("#searchInput"),

  featuredTracks: document.querySelector("#featuredTracks"),

  publicPlaylists: document.querySelector("#publicPlaylists"),

  likedTracks: document.querySelector("#likedTracks"),

  libraryPlaylists: document.querySelector("#libraryPlaylists"),

  playlistList: document.querySelector("#playlistList"),

  playlistHero: document.querySelector("#playlistHero"),

  playlistTracks: document.querySelector("#playlistTracks"),

  searchResults: document.querySelector("#searchResults"),

  queueList: document.querySelector("#queueList"),

  healthBadge: document.querySelector("#healthBadge"),

  audio: document.querySelector("#audio"),

  nowCover: document.querySelector("#nowCover"),
  nowTitle: document.querySelector("#nowTitle"),
  nowArtist: document.querySelector("#nowArtist"),

  miniCover: document.querySelector("#miniCover"),
  miniTitle: document.querySelector("#miniTitle"),
  miniArtist: document.querySelector("#miniArtist"),

  likeButton: document.querySelector("#likeButton"),

  playButton: document.querySelector("#playButton"),
  previousButton: document.querySelector("#previousButton"),
  nextButton: document.querySelector("#nextButton"),

  progressInput: document.querySelector("#progressInput"),
  volumeInput: document.querySelector("#volumeInput"),

  playFeatured: document.querySelector("#playFeatured"),

  playlistModal: document.querySelector("#playlistModal"),
  playlistForm: document.querySelector("#playlistForm"),
  playlistName: document.querySelector("#playlistName"),
  playlistDescription: document.querySelector("#playlistDescription"),
  playlistPublic: document.querySelector("#playlistPublic"),

  cancelPlaylist: document.querySelector("#cancelPlaylist"),

  newPlaylistButton: document.querySelector("#newPlaylistButton"),
  libraryPlaylistButton: document.querySelector("#libraryPlaylistButton"),

  navItems: document.querySelectorAll("[data-view]"),
  views: document.querySelectorAll(".view")
};

function showToast(message) {
  const toast = document.createElement("div");

  toast.className = "toast";

  toast.textContent = message;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("show");
  }, 50);

  setTimeout(() => {
    toast.classList.remove("show");

    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function coverUrl(item) {
  return (
    item.coverUrl ||
    item.cover_url ||
    "/assets/album-collage.png"
  );
}

function currentTrack() {
  return state.queue[state.currentIndex] || null;
}

function isLiked(trackId) {
  return state.library.likedTracks.some(
    track => track.id === trackId
  );
}

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);

  const rest = String(seconds % 60).padStart(2, "0");

  return `${minutes}:${rest}`;
}

function setLoading(value) {
  state.loading = value;

  document.body.classList.toggle(
    "loading",
    value
  );
}

function switchView(viewId) {
  els.views.forEach(view => {
    view.classList.toggle(
      "active",
      view.id === `${viewId}View`
    );
  });

  els.navItems.forEach(item => {
    item.classList.toggle(
      "active",
      item.dataset.view === viewId
    );
  });
}

function setAuthMode(mode) {
  state.mode = mode;

  const register =
    mode === "register";

  els.nameInput.classList.toggle(
    "hidden",
    !register
  );

  els.authSubmit.textContent =
    register
      ? "Create account"
      : "Log in";

  els.toggleAuth.textContent =
    register
      ? "Already have an account? Log in"
      : "Need an account? Create one";

  els.authStatus.textContent = "";
}
async function register(name, email, password) {
  const data = await api.post(
    "/api/auth/register",
    {
      name,
      email,
      password
    }
  );

  localStorage.setItem(
    "vibestream_token",
    data.token
  );

  state.user = data.user;

  showApp(data.user);

  await loadApp();
}

async function login(email, password) {
  const data = await api.post(
    "/api/auth/login",
    {
      email,
      password
    }
  );

  localStorage.setItem(
    "vibestream_token",
    data.token
  );

  state.user = data.user;

  showApp(data.user);

  await loadApp();
}

function showApp(user) {
  state.user = user;

  els.authScreen.classList.add(
    "hidden"
  );

  els.appShell.classList.remove(
    "hidden"
  );

  els.profileName.textContent =
    user.name;

  els.profileInitial.textContent =
    user.name
      .slice(0, 1)
      .toUpperCase();
}

function showAuth() {
  localStorage.removeItem(
    "vibestream_token"
  );

  state.user = null;

  els.appShell.classList.add(
    "hidden"
  );

  els.authScreen.classList.remove(
    "hidden"
  );
}

async function checkSession() {
  const token =
    localStorage.getItem(
      "vibestream_token"
    );

  if (!token) return;

  try {
    const data =
      await api.get(
        "/api/auth/me"
      );

    showApp(data.user);

    await loadApp();
  } catch (err) {
    showAuth();
  }
}

async function loadApp() {
  try {
    setLoading(true);

    const [home, library] =
      await Promise.all([
        api.get("/api/music/home"),
        api.get("/api/library")
      ]);

    state.home = home;

    state.library = library;

    els.healthBadge.textContent =
      "API Connected";

    renderAll();
  } catch (err) {
    console.error(err);

    showToast(
      "Failed loading app"
    );
  } finally {
    setLoading(false);
  }
}

async function openPlaylist(
  playlistId
) {
  try {
    const data =
      await api.get(
        `/api/library/playlists/${playlistId}`
      );

    state.currentPlaylist =
      data.playlist;

    state.currentPlaylistTracks =
      data.tracks;

    renderPlaylist();

    switchView("playlist");
  } catch (err) {
    showToast(err.message);
  }
}

async function performSearch(
  query
) {
  if (!query.trim()) {
    state.search = {
      tracks: [],
      artists: [],
      albums: [],
      playlists: []
    };

    renderSearch();

    return;
  }

  try {
    const results =
      await api.get(
        `/api/music/search?q=${encodeURIComponent(
          query
        )}`
      );

    state.search = results;

    renderSearch();
  } catch (err) {
    showToast(err.message);
  }
}

function trackCard(track) {
  const liked =
    isLiked(track.id);

  return `
    <article class="track-card">

      <img
        class="track-cover"
        src="${escapeHtml(
          coverUrl(track)
        )}"
      >

      <strong>
        ${escapeHtml(track.title)}
      </strong>

      <span class="track-meta">
        ${escapeHtml(
          track.artist.name
        )}
      </span>

      <div class="track-actions">

        <button
          class="small-button"
          data-play-track="${track.id}">
          Play
        </button>

        <button
          class="small-button save ${
            liked
              ? "active"
              : ""
          }"
          data-like-track="${track.id}">

          ${
            liked
              ? "Saved"
              : "Save"
          }

        </button>

      </div>

    </article>
  `;
}

function playlistCard(
  playlist
) {
  return `
    <button
      class="playlist-card"
      data-open-playlist="${playlist.id}">

      <img
        class="playlist-cover"
        src="${escapeHtml(
          coverUrl(playlist)
        )}"
      >

      <strong>
        ${escapeHtml(
          playlist.name
        )}
      </strong>

      <span class="track-meta">
        ${playlist.trackCount}
        tracks
      </span>

    </button>
  `;
}

function trackRow(
  track,
  index = 0
) {
  const active =
    currentTrack()?.id ===
    track.id;

  const liked =
    isLiked(track.id);

  return `
  <div class="track-row ${
    active ? "active" : ""
  }">

    <button
      data-play-track="${track.id}">

      ${
        active &&
        state.isPlaying
          ? "▶"
          : index + 1
      }

    </button>

    <div>
      <strong>
        ${escapeHtml(
          track.title
        )}
      </strong>

      <span class="track-meta">
        ${escapeHtml(
          track.artist.name
        )}
      </span>
    </div>

    <span class="track-album">
      ${escapeHtml(
        track.album?.title ||
          track.genre
      )}
    </span>

    <span>
      ${formatDuration(
        track.durationSeconds
      )}
    </span>

    <button
      data-like-track="${track.id}">

      ${
        liked
          ? "♥ Saved"
          : "♡ Save"
      }

    </button>

  </div>
  `;
}

function renderHome() {
  els.featuredTracks.innerHTML =
    state.home.featuredTracks
      .map(trackCard)
      .join("");

  els.publicPlaylists.innerHTML =
    state.home.publicPlaylists
      .map(playlistCard)
      .join("");
}

function renderLibrary() {
  els.likedTracks.innerHTML =
    state.library.likedTracks
      .map(trackRow)
      .join("");

  els.libraryPlaylists.innerHTML =
    state.library.playlists
      .map(playlistCard)
      .join("");

  els.playlistList.innerHTML =
    state.library.playlists
      .map(
        p => `
        <button
          class="playlist-link"
          data-open-playlist="${p.id}">
          ${escapeHtml(
            p.name
          )}
        </button>
      `
      )
      .join("");
}

function renderSearch() {
  els.searchResults.innerHTML =
    `
    <div class="section-head">
      <h2>Tracks</h2>
    </div>

    <div class="track-list">
      ${
        state.search.tracks
          .map(trackRow)
          .join("")
      }
    </div>

    <div class="section-head">
      <h2>Playlists</h2>
    </div>

    <div class="card-grid">
      ${
        state.search.playlists
          .map(
            playlistCard
          )
          .join("")
      }
    </div>
  `;
}
function renderPlaylist() {
  const playlist =
    state.currentPlaylist;

  if (!playlist) return;

  els.playlistHero.innerHTML =
    `
    <img
      src="${escapeHtml(
        coverUrl(playlist)
      )}"
    >

    <div>
      <p class="track-meta">
        Playlist
      </p>

      <h1>
        ${escapeHtml(
          playlist.name
        )}
      </h1>

      <p>
        ${escapeHtml(
          playlist.description
        )}
      </p>

      <button
        class="primary-button"
        data-play-playlist="${playlist.id}">

        Play Playlist

      </button>
    </div>
  `;

  els.playlistTracks.innerHTML =
    state.currentPlaylistTracks
      .map(trackRow)
      .join("");
}

function renderPlayer() {
  const track =
    currentTrack();

  if (!track) return;

  const cover =
    coverUrl(track);

  els.nowCover.style.backgroundImage =
    `url("${cover}")`;

  els.miniCover.style.backgroundImage =
    `url("${cover}")`;

  els.nowTitle.textContent =
    track.title;

  els.nowArtist.textContent =
    track.artist.name;

  els.miniTitle.textContent =
    track.title;

  els.miniArtist.textContent =
    track.artist.name;

  els.playButton.textContent =
    state.isPlaying
      ? "Ⅱ"
      : "▶";

  els.likeButton.textContent =
    isLiked(track.id)
      ? "♥"
      : "♡";

  renderQueue();
}

function renderQueue() {
  els.queueList.innerHTML =
    state.queue
      .map(
        (
          item,
          index
        ) => `
        <div
          class="queue-item ${
            index ===
            state.currentIndex
              ? "active"
              : ""
          }"
          data-jump="${index}">

          <img
            class="queue-art"
            src="${escapeHtml(
              coverUrl(item)
            )}">

          <div>

            <strong>
              ${escapeHtml(
                item.title
              )}
            </strong>

            <span>
              ${escapeHtml(
                item.artist.name
              )}
            </span>

          </div>

        </div>
      `
      )
      .join("");
}

function renderAll() {
  renderHome();

  renderLibrary();

  renderSearch();

  renderPlaylist();

  renderPlayer();
}

async function playTrack(
  trackId,
  preferredQueue
) {
  const queue =
    preferredQueue?.length
      ? preferredQueue
      : [
          ...state.home
            .featuredTracks,
          ...state.library
            .likedTracks,
          ...state.search
            .tracks,
          ...state
            .currentPlaylistTracks
        ];

  const deduped =
    [
      ...new Map(
        queue.map(
          track => [
            track.id,
            track
          ]
        )
      ).values()
    ];

  const index =
    deduped.findIndex(
      track =>
        track.id ===
        trackId
    );

  if (index < 0) return;

  state.queue = deduped;

  state.currentIndex =
    index;

  const track =
    currentTrack();

  try {
    els.audio.src =
      track.audioUrl;

    await els.audio.play();

    state.isPlaying =
      true;

    await api.post(
      `/api/music/tracks/${track.id}/play`
    );

    renderPlayer();

    showToast(
      `Playing ${track.title}`
    );
  } catch (err) {
    state.isPlaying =
      false;

    showToast(
      "Unable to play track"
    );
  }
}

async function togglePlay() {
  const track =
    currentTrack();

  if (
    !track &&
    state.home
      .featuredTracks[0]
  ) {
    await playTrack(
      state.home
        .featuredTracks[0].id,
      state.home
        .featuredTracks
    );

    return;
  }

  if (
    els.audio.paused
  ) {
    await els.audio.play();

    state.isPlaying =
      true;
  } else {
    els.audio.pause();

    state.isPlaying =
      false;
  }

  renderPlayer();
}

async function nextTrack() {
  if (
    !state.queue.length
  )
    return;

  state.currentIndex =
    state.currentIndex >=
    state.queue.length - 1
      ? 0
      : state.currentIndex +
        1;

  await playTrack(
    currentTrack().id,
    state.queue
  );
}

async function previousTrack() {
  if (
    !state.queue.length
  )
    return;

  state.currentIndex =
    state.currentIndex ===
    0
      ? state.queue.length -
        1
      : state.currentIndex -
        1;

  await playTrack(
    currentTrack().id,
    state.queue
  );
}

async function toggleLike(
  trackId
) {
  try {
    const liked =
      isLiked(trackId);

    if (liked) {
      await api.delete(
        `/api/library/likes/${trackId}`
      );
    } else {
      await api.post(
        `/api/library/likes/${trackId}`
      );
    }

    state.library =
      await api.get(
        "/api/library"
      );

    renderAll();
  } catch (err) {
    showToast(err.message);
  }
}

async function createPlaylist(
  event
) {
  event.preventDefault();

  try {
    await api.post(
      "/api/library/playlists",
      {
        name:
          els.playlistName
            .value,

        description:
          els
            .playlistDescription
            .value,

        coverUrl:
          "/assets/album-collage.png",

        isPublic:
          els
            .playlistPublic
            .checked
      }
    );

    els.playlistForm.reset();

    els.playlistModal.classList.add(
      "hidden"
    );

    state.library =
      await api.get(
        "/api/library"
      );

    renderLibrary();

    showToast(
      "Playlist created"
    );
  } catch (err) {
    showToast(err.message);
  }
}

function bindEvents() {
  els.authForm.addEventListener(
    "submit",
    async event => {
      event.preventDefault();

      try {
        if (
          state.mode ===
          "register"
        ) {
          await register(
            els.nameInput
              .value,
            els.emailInput
              .value,
            els
              .passwordInput
              .value
          );
        } else {
          await login(
            els.emailInput
              .value,
            els
              .passwordInput
              .value
          );
        }
      } catch (err) {
        els.authStatus.textContent =
          err.message;
      }
    }
  );

  els.toggleAuth.addEventListener(
    "click",
    () =>
      setAuthMode(
        state.mode ===
          "register"
          ? "login"
          : "register"
      )
  );

  els.demoLogin.addEventListener(
    "click",
    () =>
      login(
        "demo@vibestream.dev",
        "Password123!"
      )
  );

  els.logoutButton.addEventListener(
    "click",
    showAuth
  );

  document.body.addEventListener(
    "click",
    async event => {
      const play =
        event.target.closest(
          "[data-play-track]"
        );

      if (play) {
        await playTrack(
          play.dataset
            .playTrack
        );
      }

      const like =
        event.target.closest(
          "[data-like-track]"
        );

      if (like) {
        await toggleLike(
          like.dataset
            .likeTrack
        );
      }

      const open =
        event.target.closest(
          "[data-open-playlist]"
        );

      if (open) {
        await openPlaylist(
          open.dataset
            .openPlaylist
        );
      }

      const jump =
        event.target.closest(
          "[data-jump]"
        );

      if (jump) {
        state.currentIndex =
          Number(
            jump.dataset
              .jump
          );

        await playTrack(
          currentTrack().id,
          state.queue
        );
      }
    }
  );

  els.searchInput.addEventListener(
    "input",
    e =>
      performSearch(
        e.target.value
      )
  );

  els.playButton.addEventListener(
    "click",
    togglePlay
  );

  els.nextButton.addEventListener(
    "click",
    nextTrack
  );

  els.previousButton.addEventListener(
    "click",
    previousTrack
  );

  els.likeButton.addEventListener(
    "click",
    () => {
      const track =
        currentTrack();

      if (track) {
        toggleLike(
          track.id
        );
      }
    }
  );

  els.audio.addEventListener(
    "ended",
    nextTrack
  );

  els.audio.addEventListener(
    "timeupdate",
    () => {
      els.progressInput.max =
        els.audio
          .duration || 100;

      els.progressInput.value =
        els.audio
          .currentTime || 0;
    }
  );

  els.progressInput.addEventListener(
    "input",
    () => {
      els.audio.currentTime =
        Number(
          els.progressInput
            .value
        );
    }
  );

  els.volumeInput.addEventListener(
    "input",
    () => {
      els.audio.volume =
        Number(
          els.volumeInput
            .value
        );
    }
  );

  document.addEventListener(
    "keydown",
    event => {
      if (
        event.code ===
        "Space"
      ) {
        event.preventDefault();

        togglePlay();
      }

      if (
        event.code ===
        "ArrowRight"
      ) {
        nextTrack();
      }

      if (
        event.code ===
        "ArrowLeft"
      ) {
        previousTrack();
      }
    }
  );

  els.playlistForm.addEventListener(
    "submit",
    createPlaylist
  );

  els.cancelPlaylist.addEventListener(
    "click",
    () =>
      els.playlistModal.classList.add(
        "hidden"
      )
  );

  els.newPlaylistButton.addEventListener(
    "click",
    () =>
      els.playlistModal.classList.remove(
        "hidden"
      )
  );

  els.libraryPlaylistButton.addEventListener(
    "click",
    () =>
      els.playlistModal.classList.remove(
        "hidden"
      )
  );
  els.navItems.forEach(item => {

    item.addEventListener(
      "click",
      () => {
  
        const view =
          item.dataset.view;
  
        switchView(view);
  
      }
    );
  
  });
  
}

bindEvents();

setAuthMode(
  "register"
);

checkSession();
switchView("home");