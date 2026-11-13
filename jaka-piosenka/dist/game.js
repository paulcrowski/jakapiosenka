import { songs, kpop } from "./songs.js";
import { polishHits } from "./polish.js";

const CLIP = 30;
const el = Object.fromEntries(
  [...document.querySelectorAll("[id]")].map((element) => [element.id, element]),
);
let phase = "start";
const pools = new Map([["mix", [...songs, ...kpop, ...polishHits]], ["k-pop", kpop], ["polish", polishHits]]);
const decks = new Map();
let current;
let round = 0;
let active;
let takenOver = false;
let replayFailed = false;
let familyRound = 0;
let currentTurn;
let sound;

function decadeOf(year) {
  return Math.floor(year / 10) * 10;
}

function decadeLabel(decade) {
  return decade < 2000 ? `lata ${decade % 100}.` : `${decade}–${decade + 9}`;
}

for (const song of songs) {
  const key = String(decadeOf(song[3]));
  if (!pools.has(key)) pools.set(key, []);
  pools.get(key).push(song);
}

const decades = [...pools.keys()].filter((key) => /^\d/.test(key)).sort();
const labels = { mix: "Miks", "k-pop": "K-pop", polish: "Polskie hity", family: "Dzieci kontra rodzice" };
el.catalog.replaceChildren();

function addOption(select, key, label) {
  const option = document.createElement("option");
  option.value = key;
  option.textContent = label;
  select.append(option);
}

for (const key of ["mix", ...decades, "k-pop", "polish"]) {
  const count = pools.get(key).length;
  if (count) addOption(el.catalog, key, `${labels[key] ?? decadeLabel(Number(key))} (${count})`);
}
for (const key of decades) addOption(el["parents-decade"], key, decadeLabel(Number(key)));
for (const key of ["k-pop", "polish", ...decades, "mix"]) {
  if (pools.get(key).length) addOption(el["kids-category"], key, labels[key] ?? decadeLabel(Number(key)));
}
if (decades.length && kpop.length) {
  addOption(el.catalog, "family", labels.family);
  if (decades.includes("1990")) el["parents-decade"].value = "1990";
}

function nextTurn() {
  const step = familyRound % 4;
  return {
    pool: step % 2 === 0 ? el["kids-category"].value : el["parents-decade"].value,
    team: step === 0 || step === 3 ? "Dzieci" : "Rodzice",
  };
}

function updateFamily() {
  const isFamily = el.catalog.value === "family";
  el["family-picker"].hidden = !isFamily || el.catalog.disabled;
  el["parents-picker"].hidden = el["family-picker"].hidden;
  el["family-turn"].hidden = !isFamily;
  if (!isFamily) return;
  const { pool, team } = el.catalog.disabled ? currentTurn : nextTurn();
  const caption = el.catalog.disabled ? "" : "Następna runda: ";
  el["family-turn"].textContent = `${caption}${team} mają pierwszą próbę · ${labels[pool] ?? decadeLabel(Number(pool))}`;
}

function unlockSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    sound ??= new Audio();
    if (sound.state === "suspended") sound.resume().catch(() => {});
  } catch {
    // Playback and guessing remain available if audio feedback is blocked.
  }
}

function playEndSignal() {
  if (sound?.state !== "running") return;
  const now = sound.currentTime;
  for (const [frequency, delay] of [[660, 0], [880, 0.14]]) {
    const start = now + delay;
    const tone = sound.createOscillator();
    const volume = sound.createGain();
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.18, start + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
    tone.connect(volume).connect(sound.destination);
    tone.start(start);
    tone.stop(start + 0.18);
  }
}

const screens = {
  countdown: ["ZA CHWILĘ", "Odłóż telefon", "Po odliczaniu pojawi się odtwarzacz.", "3"],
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
  if (next === "guessing") {
    const year = /^\d/.test(currentTurn?.pool ?? el.catalog.value) ? "dokładny rok" : "rok lub dekadę";
    const who = takenOver ? "Teraz odpowiada każdy przy stole." : currentTurn
      ? `${currentTurn.team} mają pierwszą próbę.` : "Wybrana osoba ma pierwszą próbę.";
    const note = replayFailed ? " Nie udało się powtórzyć fragmentu." : "";
    el.hint.textContent = `${who} Zgadnijcie tytuł, wykonawcę i ${year}.${note}`;
  }
  el["main-button"].firstElementChild.textContent = button;
  el["main-button"].disabled = ["countdown", "loading", "playing", "empty"].includes(next);
  el.catalog.disabled = hasPlayer || ["countdown", "guessing", "empty"].includes(next);
  el["round-actions"].hidden = next !== "guessing";
  el.takeover.hidden = takenOver;
  el.skip.hidden = !hasPlayer;
  el["player-shell"].hidden = !hasPlayer;
  el.clock.hidden = !hasPlayer;
  el.art.hidden = hasPlayer || next === "answer";
  el.answer.hidden = next !== "answer";
  updateFamily();
}

function draw(category) {
  if (!decks.has(category)) decks.set(category, { queue: [], last: undefined });
  const deck = decks.get(category);
  if (!deck.queue.length) {
    const queue = [...pools.get(category)];
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    if (queue.length > 1 && queue.at(-1) === deck.last) {
      [queue[0], queue[queue.length - 1]] = [queue.at(-1), queue[0]];
    }
    deck.queue = queue;
  }
  deck.last = deck.queue.pop();
  return deck.last;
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
  replayFailed = next === "error" && session.replay;
  if (next === "guessing") playEndSignal();
  show(replayFailed ? "guessing" : next);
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
  currentTurn = el.catalog.value === "family" ? nextTurn() : undefined;
  current = draw(currentTurn?.pool ?? el.catalog.value);
  if (phase === "start" || phase === "answer") round++;
  takenOver = false;
  playClip(false);
}

function playClip(replay) {
  unlockSound();
  replayFailed = false;
  show("countdown");
  const button = el["main-button"].firstElementChild;
  setTimeout(() => { button.textContent = "2"; }, 1000);
  setTimeout(() => { button.textContent = "1"; }, 2000);
  setTimeout(() => startClip(replay), 3000);
}

function startClip(replay) {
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
  const session = { frame, start, end, replay, started: false };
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
  el.song.textContent = title;
  el.artist.textContent = artist;
  el.year.textContent = `${year} · ${decadeLabel(decadeOf(year))}`;
  el["video-link"].href = `https://www.youtube.com/watch?v=${videoId}`;
  if (currentTurn) familyRound++;
  show("answer");
}

el["main-button"].addEventListener("click", () => {
  if (phase === "guessing") reveal();
  else if (phase === "blocked") {
    unlockSound();
    active?.player?.playVideo();
  }
  else if (["start", "answer", "error"].includes(phase)) playRound();
});
el.skip.addEventListener("click", playRound);
el.replay.addEventListener("click", () => {
  if (phase === "guessing") playClip(true);
});
el.takeover.addEventListener("click", () => {
  if (phase === "guessing" && !takenOver) {
    takenOver = true;
    show("guessing");
    el["main-button"].focus();
  }
});
el.catalog.addEventListener("change", updateFamily);
for (const picker of [el["kids-category"], el["parents-decade"]]) {
  picker.addEventListener("change", () => {
    familyRound = 0;
    updateFamily();
  });
}
if (pools.get("mix").length) {
  updateFamily();
  loadApi();
} else {
  show("empty");
}
