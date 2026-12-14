/* BloomWish — YouTube song support.
   Reads YouTube links and runs a small, visible YouTube player.
   YouTube's rules: the player must stay visible (at least 200 x 200 px) while it plays,
   so the song is paused whenever its player is hidden. */
(() => {
  const ID = /^[A-Za-z0-9_-]{11}$/;

  // "90", "90s", "1m30s", "1h2m3s" -> seconds
  function parseTime(value) {
    const text = String(value || '').trim().toLowerCase();
    if (!text) return 0;
    if (/^\d+$/.test(text)) return Math.min(36000, Number(text));
    const match = text.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    if (!match) return 0;
    const seconds = (Number(match[1] || 0) * 3600) + (Number(match[2] || 0) * 60) + Number(match[3] || 0);
    return Math.min(36000, seconds);
  }

  // Accepts youtu.be, youtube.com/watch, /shorts, /embed, /live, music.youtube.com, or a bare video ID.
  function parse(input) {
    const text = String(input || '').trim();
    if (!text) return null;
    if (ID.test(text)) return { id: text, start: 0 };
    let url;
    try { url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`); } catch (_) { return null; }
    const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
    let id = '';
    if (host === 'youtu.be') id = url.pathname.split('/')[1] || '';
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (url.pathname === '/watch') id = url.searchParams.get('v') || '';
      else id = (url.pathname.match(/^\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})/) || [])[1] || '';
    }
    if (!ID.test(id)) return null;
    return { id, start: parseTime(url.searchParams.get('t') || url.searchParams.get('start')) };
  }

  let apiPromise = null;
  function loadApi() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (!apiPromise) {
      apiPromise = new Promise((resolve, reject) => {
        const previous = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => { previous?.(); resolve(window.YT); };
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.onerror = () => reject(new Error('YouTube could not load'));
        document.head.appendChild(script);
        window.setTimeout(() => reject(new Error('YouTube took too long')), 12000);
      });
      apiPromise.catch(() => { apiPromise = null; });
    }
    return apiPromise;
  }

  // Creates a player inside `host`. Handlers: ready(title), userPlay(), userPause(), error(code), blocked().
  function create(host, song, handlers = {}) {
    let player = null;
    let ready = false;
    let state = -1;
    let want = false;
    let selfPause = false;
    let destroyed = false;
    const control = {
      id: song.id,
      failed: false,
      get playing() { return state === 1 || state === 3; },
      play() {
        want = true;
        if (ready && !control.playing) player.playVideo();
      },
      pause() {
        want = false;
        if (ready && control.playing) { selfPause = true; player.pauseVideo(); }
      },
      destroy() {
        destroyed = true;
        try { player?.destroy(); } catch (_) { /* already gone */ }
        host.replaceChildren();
      }
    };
    const fail = (code) => {
      if (control.failed || destroyed) return;
      control.failed = true;
      want = false;
      handlers.error?.(code);
    };
    loadApi().then((YT) => {
      if (destroyed) return;
      const mount = document.createElement('div');
      host.replaceChildren(mount);
      const playerVars = { start: song.start || 0, playsinline: 1, rel: 0 };
      if (location.origin && location.origin !== 'null') playerVars.origin = location.origin;
      player = new YT.Player(mount, {
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        videoId: song.id,
        playerVars,
        events: {
          onReady() {
            ready = true;
            let title = '';
            try { title = player.getVideoData?.().title || ''; } catch (_) { /* optional */ }
            handlers.ready?.(title);
            if (want) player.playVideo();
          },
          onStateChange(event) {
            state = event.data;
            if (state === 0) { // ended: loop the song
              player.seekTo(song.start || 0, true);
              if (want) player.playVideo();
              return;
            }
            if (state === 1 && !want) { want = true; handlers.userPlay?.(); }
            if (state === 2) {
              if (selfPause) selfPause = false;
              else if (want) { want = false; handlers.userPause?.(); }
            }
          },
          onError(event) { fail(event.data); },
          onAutoplayBlocked() { handlers.blocked?.(); }
        }
      });
    }).catch(() => fail('load'));
    return control;
  }

  window.BloomYouTube = { parse, create };
})();
