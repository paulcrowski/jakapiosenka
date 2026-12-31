import { songs, kpop, top250 } from "./songs.js";
import { polishHits } from "./polish.js";
import { genreKeys, genreLabels, genrePools, genreMetadataOnly } from "./genres.js";

let CLIP = 30;
const el = Object.fromEntries(
  [...document.querySelectorAll("[id]")].map((element) => [element.id, element]),
);
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem("quiz."+key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem("quiz."+key, JSON.stringify(value)); } catch {}
}
const en = load("language","pl") === "en";
const t = (pl, english) => en ? english : pl;
el.lang.onclick = () => {
  save("language", en ? "pl" : "en");
  location.reload();
};
if (en) {
  document.documentElement.lang = "en";
  document.title = "Name that song · Music quiz";
  el.lang.textContent = "PL";
  el.lang.setAttribute("aria-label","Polski");
  document.querySelector(".brand").lastChild.nodeValue = " NAME THAT SONG";
  el.title.firstChild.nodeValue = "Guess the song";
  el["round-label"].textContent = "READY TO PLAY?";
  el["round-title"].textContent = "Ready for the first track?";
  el.hint.textContent = "You have 3 seconds to put your phone face down.";
  el["main-button"].firstElementChild.textContent = "Play a song";
  el.flash.nextElementSibling.textContent = "Lightning · 5 s";
  el.auto.nextElementSibling.textContent = "Hands-free";
  el.categories.querySelector("small").textContent = "Choose one or more categories";
  const info = el.categories.querySelector("p");
  info.firstChild.nodeValue = "Global Top 250 · ";
  info.lastChild.nodeValue = " · Dec 25, 2026. Guess the song and artist.";
  el["kids-category"].previousElementSibling.textContent = "Kids’ category";
  el["parents-decade"].previousElementSibling.textContent = "Parents’ decade";
  el.replay.textContent = "Replay clip";
  el.takeover.textContent = "Open to everyone";
  el.skip.textContent = "Skip song";
  el.song.previousElementSibling.textContent = "Song";
  el.artist.previousElementSibling.textContent = "Artist";
  el["video-link"].textContent = "Open on YouTube ↗";
  el.progress.setAttribute("aria-label","Clip progress");
}
let automaticTimer;
function schedule() {
  clearInterval(automaticTimer);
  el.timer.hidden = !el.auto.checked;
  if (!el.auto.checked || manualRound) { el.timer.hidden = true; return; }
  const guessing = phase === "guessing";
  if (!guessing && phase !== "answer") {
    el.timer.textContent = t("10 s na zgadywanie · 5 s na wynik","10 s to guess · 5 s to see the answer");
    return;
  }
  const deadline = Date.now() + (guessing ? 10000 : 5000);
  function tick() {
    const left = Math.ceil((deadline-Date.now())/1000);
    if (left <= 0) {
      clearInterval(automaticTimer);
      if (guessing) reveal(); else playRound();
      return;
    }
    el.timer.textContent = (guessing ? t("Odpowiedź za ","Answer in ") : t("Następna runda za ","Next round in ")) + left + " s";
  }
  tick();
  automaticTimer = setInterval(tick, 200);
}
el.auto.onchange = () => {
  if (manualRound) el.auto.checked = false;
  if (phase === "answer") show("answer");
  else schedule();
};
function duration() {
  CLIP = el.flash.checked ? 5 : 30;
  el.progress.max = CLIP;
  document.querySelector(".lead").textContent = t("Zgadnijcie tytuł, wykonawcę i rok lub dekadę. ", "Guess the song, artist and year or decade. ") + CLIP + t(" s muzyki."," seconds of music.");
}
el.flash.onchange = duration;
duration();
let phase = "start";
const unique = tracks => [...new Map(tracks.map(track => [track[0],track])).values()];
const pools = new Map([["mix", unique([...top250, ...songs, ...kpop, ...polishHits])], ["top", top250], ["k-pop", kpop], ["polish", polishHits]]);

for (const [key, tracks] of genrePools) pools.set(key, tracks);
let current;
let manualRound = false, manualTimer;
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
  if (en) return decade + "s";
  return decade < 2000 ? `lata ${decade % 100}.` : `${decade}–${decade + 9}`;
}

for (const song of songs) {
  const key = String(decadeOf(song[3]));
  if (!pools.has(key)) pools.set(key, []);
  pools.get(key).push(song);
}

const decades = [...pools.keys()].filter((key) => /^\d/.test(key)).sort();
const labels = { top: "Top 250 · 2026", mix: "Miks", "k-pop": "K-pop", polish: "Polskie hity", family: "Dzieci kontra rodzice", ...genreLabels };
if (en) Object.assign(labels,{mix:"Mix",polish:"Polish hits",family:"Kids vs parents"});
let category = "mix";
let locked = false;

function addOption(select, key, label) {
  const option = document.createElement("option");
  option.value = key;
  option.textContent = label;
  select.append(option);
}

const choices = ["mix", "top", "polish", "k-pop", ...genreKeys, ...decades, "family"];
const storedCategories = load("categories", ["mix"]);
const validCategories = Array.isArray(storedCategories) ? storedCategories.filter(k => choices.includes(k)) : [];
// Mix and family are exclusive modes, even after an old/corrupt saved preference.
const selected = new Set(validCategories.includes("family") ? ["family"] : validCategories.includes("mix") ? ["mix"] : validCategories);
if (!selected.size) selected.add("mix");
const nameOf = key => labels[key] ?? decadeLabel(Number(key));
for (const key of choices) {
  const button = document.createElement("button");
  button.type = "button";
  button.value = key;
  button.textContent = nameOf(key);
  button.onclick = () => {
    if (locked) return;
    if (key === "mix" || key === "family") selected.clear();
    selected.delete("mix");
    selected.delete("family");
    if (selected.has(key)) selected.delete(key);
    else selected.add(key);
    if (!selected.size) selected.add("mix");
    save("categories", [...selected]);
    refreshSelection();
    updateFamily();
    if (selected.has("family")) el.categories.open = false;
  };
  el.genres.append(button);
}

function refreshSelection() {
  const keys = choices.filter(key => selected.has(key));
  const key = keys.length === 1 ? keys[0] : "custom";
  if (key === "custom") {
    pools.set(key, unique(keys.flatMap(k => pools.get(k))));

  }
  category = key;
  const manualSelected = keys.some(k => genreKeys.includes(k));
  el["genre-note"].hidden = !manualSelected;
  el["genre-note"].textContent = t("Te kategorie losują tytuły. Muzykę odtwarzasz z własnego źródła.", "These genres draw song titles. Play the music from your own source.");
  for (const button of el.genres.children)
    button.setAttribute("aria-pressed", selected.has(button.value));
  el.selection.textContent = keys.map(nameOf).join(" + ") +
    (key === "family" ? "" : " (" + pools.get(key).length + ")");
}
refreshSelection();
for (const key of decades) addOption(el["parents-decade"], key, decadeLabel(Number(key)));
for (const key of ["k-pop", "polish", "top", ...genreKeys, ...decades, "mix"]) {
  if (pools.get(key).length) addOption(el["kids-category"], key, labels[key] ?? decadeLabel(Number(key)));
}
if (decades.length && kpop.length) {

  if (decades.includes("1990")) el["parents-decade"].value = "1990";
}

function nextTurn() {
  const step = familyRound % 4;
  return {
    pool: step % 2 === 0 ? el["kids-category"].value : el["parents-decade"].value,
    team: step === 0 || step === 3 ? t("Dzieci","Kids") : t("Rodzice","Parents"),
  };
}

function updateFamily() {
  const isFamily = category === "family";
  el["family-picker"].hidden = !isFamily || el.categories.hidden;
  el["parents-picker"].hidden = el["family-picker"].hidden;
  el["family-turn"].hidden = !isFamily;
  if (!isFamily) return;
  const { pool, team } = locked ? currentTurn : nextTurn();
  const caption = locked ? "" : t("Następna runda: ","Next round: ");
  el["family-turn"].textContent = `${caption}${team} ${t("mają pierwszą próbę","go first")} · ${labels[pool] ?? decadeLabel(Number(pool))}`;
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
  manualReady: ["WŁASNE ŹRÓDŁO", "Prowadzący, przygotuj utwór", "Odtwórz ten utwór ze swojego źródła. Pozostali nie patrzą na ekran.", "Ukryj tytuł i start"],
  manualListening: ["SŁUCHAJ", "Słuchaj i zgaduj", "Muzyka z Twojego odtwarzacza. Po sygnale pokaż odpowiedź.", "Trwa runda…"],
  empty: ["LISTA UTWORÓW", "Brak piosenek", "Dodaj utwory do listy i odśwież stronę.", "Brak utworów"],
};

if (en) Object.assign(screens, {
  countdown:["GET READY","Put your phone down","The player will appear after the countdown.","3"],
  loading:["YOUTUBE","Loading clip…","Turn your phone face down when the music starts.","Loading…"],
  blocked:["YOUTUBE","Start playback","Tap ▶ in the YouTube player, then turn the phone over.","Play clip"],
  playing:["","Listen and guess","Turn your phone face down until the signal.","Playing…"],
  guessing:["GUESS","What’s this song?","","Show answer"],
  answer:["ANSWER","Ready for another song?","Start the next round when you’re ready.","Next song"],
  error:["TRY AGAIN","Playback failed","Check your connection or try another song.","Try another"],
  manualReady:["YOUR SOURCE","Host, prepare the track","Play this track from your own source. Other players should look away.","Hide title and start"],
  manualListening:["LISTEN","Listen and guess","Music plays from your own player. Reveal the answer after the signal.","Round in progress…"],
  empty:["TRACKS","No songs","No tracks available.","No songs"]
});
function show(next) {
  phase = next;
  const [mode, title, hint, button] = screens[next];
  const hasPlayer = ["loading", "blocked", "playing"].includes(next);
  const manualListening = next === "manualListening";
  const manualReady = next === "manualReady";
  el["manual-card"].hidden = !manualReady;
  el["manual-label"].textContent = t("Tylko dla prowadzącego", "Host only");
  el["manual-song-label"].textContent = t("Tytuł", "Song");
  el["manual-artist-label"].textContent = t("Wykonawca", "Artist");
  el.mode.textContent = next === "playing" ? CLIP + t(" SEKUND"," SECONDS") : mode;
  el["round-label"].textContent = `${t("RUNDA","ROUND")} ${String(round).padStart(2, "0")}`;
  el["round-title"].textContent = title;
  el.hint.textContent = hint;
  if (!en && next === "guessing") {
    const year = /^\d/.test(currentTurn?.pool ?? category) ? "dokładny rok" : "rok lub dekadę";
    const who = takenOver ? "Teraz odpowiada każdy przy stole." : currentTurn
      ? `${currentTurn.team} mają pierwszą próbę.` : "Wybrana osoba ma pierwszą próbę.";
    const note = replayFailed ? " Nie udało się powtórzyć fragmentu." : "";
    el.hint.textContent = `${who} Zgadnijcie ${current[3] ? "tytuł, wykonawcę i " + year : "tytuł i wykonawcę"}.${note}`;
  }
  if (en && next === "guessing") {
    const who = takenOver ? "Everyone can guess." : currentTurn ? currentTurn.team+" go first." : "The chosen player goes first.";
    const year = /^\d/.test(currentTurn?.pool ?? category) ? "the exact year" : "the year or decade";
    el.hint.textContent = who + " Guess the song and artist" + (current[3] ? ", plus " + year : "") + "." + (replayFailed ? " Replay failed." : "");
  }
  if (next === "answer" && el.auto.checked) {
    el["round-title"].textContent = t("Oto odpowiedź", "Here’s the answer");
    el.hint.textContent = t("Odznacz tryb bezobsługowy, żeby zatrzymać grę.", "Turn off hands-free mode to stop here.");
  }
  el["main-button"].firstElementChild.textContent = button;
  el["main-button"].disabled = ["countdown", "loading", "playing", "empty", "manualListening"].includes(next);
  locked = hasPlayer || manualReady || manualListening || ["countdown", "guessing", "empty"].includes(next);
  el.lang.hidden = locked || (next === "answer" && el.auto.checked);
  el.flash.parentElement.hidden = locked;
  el.categories.hidden = locked || (next === "answer" && el.auto.checked);
  schedule();
  if (locked) el.categories.open = false;
  el["round-actions"].hidden = next !== "guessing";
  el.takeover.hidden = takenOver;
  el.replay.hidden = manualRound;
  el.auto.disabled = manualRound && locked;
  el.skip.hidden = !hasPlayer && !manualReady;
  el["player-shell"].hidden = !hasPlayer;
  el.clock.hidden = !hasPlayer && !manualListening;
  el.art.hidden = hasPlayer || manualReady || manualListening || next === "answer";
  el.answer.hidden = next !== "answer";
  updateFamily();
}

const savedHistory = load("history", {});
const historyById = Object.create(null);
const catalogIds = new Set([...pools.values()].flatMap(pool => pool.map(track => track[0])));
if (savedHistory && typeof savedHistory === "object" && !Array.isArray(savedHistory)) {
  for (const [id, value] of Object.entries(savedHistory)) {
    if (!catalogIds.has(id) || !value || typeof value !== "object") continue;
    historyById[id] = {seen:value.seen === true};
    if (Number.isInteger(value.start) && value.start >= 5 && value.start <= 49) historyById[id].start = value.start;
  }
}
const failed = new Set();
let clipStart, attempts = 0;
const pick = items => items[Math.floor(Math.random()*items.length)];
function draw(key) {
  const keys = key === "mix" ? [...decades,"polish","k-pop","top"] : key === "custom" ? [...selected] : [key];
  const groups = keys.map(k => pools.get(k).filter(x => !failed.has(x[0])))
    .filter(group => group.length);
  if (!groups.length) return null;
  // Keep the category-balanced draw, but never reset just one exhausted category.
  // A new cycle starts only when all eligible IDs in the selected pools were played.
  let available = groups.map(group => group.filter(([id]) => !historyById[id]?.seen)).filter(group => group.length);
  if (!available.length) {
    for (const group of groups) for (const [id] of group) historyById[id].seen = false;
    available = groups;
  }
  const withoutCurrent = available.map(group=>group.filter(x=>x[0]!==current?.[0])).filter(group=>group.length);
  const track = pick(pick(withoutCurrent.length ? withoutCurrent : available));
  const previous = historyById[track[0]]?.start;
  clipStart = 5 + Math.floor(Math.random()*45);
  if (clipStart === previous) clipStart = clipStart === 49 ? 5 : clipStart+1;
  return track;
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
  if (next === "error" && !session.replay && attempts < 4) {
    failed.add(current[0]);
    const replacement = draw(currentTurn?.pool ?? category);
    if (replacement) {
      attempts++;
      current = replacement;
      startClip(false);
      return;
    }
  }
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
          if (!session.started) {
            if (!session.replay) globalThis.quizMetrics?.classicRound();
            historyById[current[0]] = {seen:true, start:session.start};
            save("history",historyById);

          }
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
  clearInterval(manualTimer);
  if (active) {
    attempts = 4;
    closePlayer(active, "error");
  }
  attempts = 0;
  if (phase === "error") failed.clear();
  currentTurn = category === "family" ? nextTurn() : undefined;
  current = draw(currentTurn?.pool ?? category);
  if (!current) { show("error"); return; }
  if (phase === "start" || phase === "answer") round++;
  takenOver = false;
  replayFailed = false;
  manualRound = genreMetadataOnly(current) || genreKeys.includes(currentTurn?.pool ?? category) || (category === "custom" && [...selected].some(k=>genreKeys.includes(k)));
  if (manualRound) {
    el.auto.checked = false;
    el["manual-song"].textContent = current[1];
    el["manual-artist"].textContent = current[2];
    show("manualReady");
    return;
  }
  playClip(false);
}

function startManualRound() {
  if (!manualRound || phase !== "manualReady") return;
  unlockSound();
  historyById[current[0]] = {seen:true};
  save("history",historyById);
  setTime(0);
  show("manualListening");
  globalThis.quizMetrics?.classicRound();
  const began = Date.now();
  clearInterval(manualTimer);
  manualTimer = setInterval(() => {
    const elapsed = (Date.now()-began)/1000;
    setTime(elapsed);
    if (elapsed < CLIP) return;
    clearInterval(manualTimer);
    playEndSignal();
    show("guessing");
  }, 100);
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
  if (manualRound || genreMetadataOnly(current)) return;
  const [videoId] = current;
  const start = clipStart;
  const end = start + CLIP;
  const frame = document.createElement("iframe");
  const params = new URLSearchParams({
    enablejsapi: 1, origin: location.origin, start, end,
    autoplay: 1, playsinline: 1, rel: 0, fs: 0,
  });
  frame.title = t("Odtwarzacz YouTube","YouTube player");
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
  el.year.previousElementSibling.textContent = year || !current[5] ? t("Rok / dekada","Year / decade") : "Top 250 · 2026";
  el.year.textContent = year ? `${year} · ${decadeLabel(decadeOf(year))}` : current[5] ? t("Miejsce ","Rank ") + current[5] : "—";
  el["video-link"].hidden = manualRound;
  if (manualRound) el["video-link"].removeAttribute("href");
  else el["video-link"].href = `https://www.youtube.com/watch?v=${videoId}`;
  if (currentTurn) familyRound++;
  show("answer");
}

el["main-button"].addEventListener("click", () => {
  if (phase === "manualReady") startManualRound();
  else if (phase === "guessing") reveal();
  else if (phase === "blocked") {
    unlockSound();
    active?.player?.playVideo();
  }
  else if (["start", "answer", "error"].includes(phase)) playRound();
});
el.skip.addEventListener("click", playRound);
el.replay.addEventListener("click", () => {
  if (phase === "guessing" && !manualRound) playClip(true);
});
el.takeover.addEventListener("click", () => {
  if (phase === "guessing" && !takenOver) {
    takenOver = true;
    show("guessing");
    el["main-button"].focus();
  }
});

for (const picker of [el["kids-category"], el["parents-decade"]]) {
  picker.addEventListener("change", () => {
    familyRound = 0;
    updateFamily();
  });
}
if (pools.get("mix").length) {
  updateFamily();
} else {
  show("empty");
}
