import { songs } from "./songs.js";

const CLIP = 30;
const el = Object.fromEntries(
  [...document.querySelectorAll("[id]")].map((element) => [element.id, element]),
);
let phase = "start";
let queue = [];
let last;
let current;
let round = 0;
let active;

const screens = {
  loading: ["YOUTUBE", "Ładuję fragment…", "Gdy usłyszysz muzykę, odwróć telefon.", "Ładowanie…"],
  blocked: ["YOUTUBE", "Włącz odtwarzanie", "Dotknij przycisku ▶ w odtwarzaczu YouTube i odwróć telefon.", "Uruchom fragment"],
  playing: ["30 SEKUND", "Słuchaj i zgaduj", "Odłóż telefon ekranem do dołu. Po fragmencie wróć do karty.", "Trwa odtwarzanie…"],
  guessing: ["ZGADUJ", "Co to za piosenka?", "Powiedz na głos tytuł, wykonawcę i rok lub dekadę.", "Pokaż odpowiedź"],
  answer: ["ODPOWIEDŹ", "Gotowi na kolejny kawałek?", "Wylosuj następną kartę, kiedy będziecie gotowi.", "Losuj kolejną"],
  error: ["SPRÓBUJ PONOWNIE", "Nie udało się odtworzyć", "YouTube nie udostępnił fragmentu. Możesz wylosować inny utwór.", "Losuj inną"],
  empty: ["LISTA UTWORÓW", "Brak piosenek", "Dodaj utwory do listy i odśwież stronę.", "Brak utworów"],
};

function show(next) {
  phase = next;
  const [mode, title, hint, button] = screens[next];
  const hasPlayer = ["loading", "blocked", "playing"].includes(next);
  el.mode.textContent = mode;
  el["round-label"].textContent = `RUNDA ${String(round).padStart(2, "0")}`;
  el["round-title"].textContent = title;
  el.hint.textContent = hint;
  el["main-button"].firstElementChild.textContent = button;
  el["main-button"].disabled = ["loading", "playing", "empty"].includes(next);
  el.skip.hidden = !hasPlayer;
  el["player-shell"].hidden = !hasPlayer;
  el.clock.hidden = !hasPlayer;
  el.art.hidden = hasPlayer || next === "answer";
  el.answer.hidden = next !== "answer";
}

function draw() {
  if (!queue.length) {
    queue = [...songs];
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    if (queue.length > 1 && queue.at(-1) === last) {
      [queue[0], queue[queue.length - 1]] = [queue.at(-1), queue[0]];
    }
  }
  last = queue.pop();
  return last;
}

function setTime(seconds) {
  const elapsed = Math.min(CLIP, Math.max(0, seconds));
  el.progress.value = elapsed;
  el.remaining.textContent = `0:${String(Math.ceil(CLIP - elapsed)).padStart(2, "0")}`;
}

function closePlayer(session, next) {
  if (active !== session) return;
  active = undefined;
  clearTimeout(session.timeout);
  clearInterval(session.tick);
  session.player?.destroy();
  el["player-shell"].replaceChildren();
  show(next);
}

function attachPlayer(session) {
  if (active !== session || session.player || !window.YT?.Player) return;
  session.player = new YT.Player(session.frame, {
    events: {
      onReady: () => {
        if (active !== session) return;
        clearTimeout(session.timeout);
        session.timeout = setTimeout(() => {
          if (active === session && phase === "loading") show("blocked");
        }, 4500);
      },
      onAutoplayBlocked: () => {
        if (active === session && !session.started) show("blocked");
      },
      onError: () => closePlayer(session, "error"),
      onStateChange: ({ data, target }) => {
        if (active !== session) return;
        if (data === YT.PlayerState.PLAYING) {
          clearTimeout(session.timeout);
          session.started = true;
          if (phase !== "playing") show("playing");
        } else if (data === YT.PlayerState.ENDED && session.started) {
          closePlayer(session, "guessing");
        } else if (data === YT.PlayerState.PAUSED && session.started) {
          const position = target.getCurrentTime();
          if (position >= session.end - 0.3) closePlayer(session, "guessing");
          else show("blocked");
        }
      },
    },
  });
}

window.onYouTubeIframeAPIReady = () => {
  if (active) attachPlayer(active);
};

let apiScript;
function loadApi() {
  if (apiScript || window.YT?.Player) return;
  apiScript = document.createElement("script");
  apiScript.src = "https://www.youtube.com/iframe_api";
  apiScript.onerror = () => {
    apiScript.remove();
    apiScript = undefined;
    if (active) closePlayer(active, "error");
  };
  document.head.append(apiScript);
}

function playRound() {
  if (active) closePlayer(active, "error");
  current = draw();
  round++;
  const [videoId, , , , start] = current;
  const end = start + CLIP;
  const frame = document.createElement("iframe");
  const params = new URLSearchParams({
    enablejsapi: 1, origin: location.origin, start, end,
    autoplay: 1, playsinline: 1, rel: 0, fs: 0,
  });
  frame.title = "Odtwarzacz YouTube";
  frame.allow = "autoplay; encrypted-media; picture-in-picture";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.src = `https://www.youtube.com/embed/${videoId}?${params}`;
  const session = { frame, start, end, started: false };
  active = session;
  setTime(0);
  show("loading");
  el["player-shell"].replaceChildren(frame);
  session.timeout = setTimeout(() => closePlayer(session, "error"), 16000);
  session.tick = setInterval(() => {
    if (active !== session || !session.started) return;
    const position = session.player.getCurrentTime();
    setTime(position - session.start);
    // End is also enforced inside the iframe if this tab's timers are throttled.
    if (position >= session.end) closePlayer(session, "guessing");
  }, 180);
  attachPlayer(session);
  loadApi();
}

function reveal() {
  const [videoId, title, artist, year] = current;
  const decade = Math.floor(year / 10) * 10;
  el.song.textContent = title;
  el.artist.textContent = artist;
  el.year.textContent = `${year} · lata ${decade % 100 === 0 ? decade + "–" + (decade + 9) : decade % 100 + "."}`;
  el["video-link"].href = `https://www.youtube.com/watch?v=${videoId}`;
  show("answer");
}

el["main-button"].addEventListener("click", () => {
  if (phase === "guessing") reveal();
  else if (phase === "blocked") active?.player?.playVideo();
  else if (["start", "answer", "error"].includes(phase)) playRound();
});
el.skip.addEventListener("click", playRound);
if (songs.length) loadApi();
else show("empty");
