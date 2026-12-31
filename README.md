# Jaka piosenka? / Guess the song

**[Zagraj online / Play online](https://jaka-piosenka-quiz-30.morepol00.chatgpt.site)** · [Paul Crow](https://paulcrow.pl/)

## Polski

Rodzinny quiz muzyczny na jeden telefon lub na TV i 2–8 telefonów. Wspólny pokój, QR, lobby, ręczny start i punkty na telefonach. Telewizor pokazuje zegar i wyniki, nie teledysk. Odtwarzaj muzykę z własnego, uprawnionego źródła lub opcjonalnie z własnych lokalnych plików audio; pliki nie są wysyłane do serwera.

1. Wybierz **TV i telefony** i utwórz pokój z pseudonimami.
2. Otwórz ekran TV (Chrome Cast, AirPlay lub HDMI); gracze skanują QR i wybierają miejsce.
3. Gdy wszyscy dołączą, gospodarz uruchamia rundę. Na telefonie można zapisać maksymalnie 3 punkty: tytuł, wykonawca, rok/dekada. Odpowiedź pojawia się po odsłonięciu.

Klasyczny quiz działa na jednym urządzeniu, z trybem dzieci kontra rodzice i PL/EN. Kategorie obejmują dekady, miks, polskie hity, K-pop, Top 250, Disco polo (37), Rock (183), Latino (114) i French (47). Cztery nowe kategorie to 381 kart **metadanych**, nie nagrania: tytuł jest losowany, a muzykę odtwarza prowadzący z własnego źródła.

## English

A family music quiz on one phone or a TV with 2–8 phones. Shared rooms, QR joining, a waiting lobby, manual start and mobile scoring. The TV displays the timer and scores, not music videos. Play music from your own authorized source, or optionally use your own local audio files; these files never reach the server.

1. Choose **TV and phones**, create a room and enter nicknames.
2. Open the TV screen (Chrome Cast, AirPlay or HDMI); players scan the QR code and select a seat.
3. Start when everyone has joined. Score up to three points on each phone: title, artist and year/decade. Answers are revealed at the end of the round.

The classic single-device quiz offers Polish/English and children-versus-parents mode. Categories include decades, mixed hits, Polish hits, K-pop, Top 250, Disco polo (37), Rock (183), Latino (114) and French (47). The four new categories contain 381 **metadata cards**, not recordings; the host plays from their own authorized source. The multiplayer UI is currently Polish.

## Uruchomienie lokalne / Local setup

Node.js 22.13+; from the repository root, run `cd site` first. The full room game requires the Cloudflare Worker and a local D1 database, not a static file server.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --file drizzle/0000_music_rooms.sql --persist-to .wrangler/state
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --file drizzle/0001_quiz_usage_daily.sql --persist-to .wrangler/state
npm start
```

Run the migrations in order only on a fresh local database; if you already have V15, apply only 0001. `node serve.mjs` now starts the same full local Worker as `npm start`. Open the local address printed by Wrangler (normally http://127.0.0.1:8787). To play across real devices, use the public live URL above. The default local server is loopback-only. A self-hosted deployment must configure its own D1 binding/database and migrations; do not copy production credentials or room data.

## Testy / Tests

```sh
npm test
npm run typecheck
npm run build
```

Tests use isolated SQLite and simulated browser clients; no production rooms or music are accessed. The TV and phone flows were previously browser-tested; a physical TV is not certified by automated tests. Rooms expire after 12 hours. Share room codes only with your group; do not use full personal details.

## Kod / Source

The active V17 source is in `site/`. The previous standalone single-phone version remains in `jaka-piosenka/` for historical reference; do not use it to start the current multiplayer game.

Poniższe ścieżki są względem `site/`. Poprzedni quiz pozostaje w `jaka-piosenka/` jako wersja archiwalna.


- [`site/public/play/`](site/public/play/) — classic quiz, TV and phone interface, metadata catalogs and QR assets.
- [`site/app/api/room/route.ts`](site/app/api/room/route.ts) — room, round and score API; [`site/drizzle/`](site/drizzle/) — schema migration.
- `test-room-api.mjs`, `test-room-client.mjs`, `test-genres.mjs` — automated checks.
- Metadata sources: [YouTube Music Hits](https://huggingface.co/datasets/akbargherbal/youtube-music-hits) (Wikidata), [Songseeker Hitster Playlists](https://github.com/andygruber/songseeker-hitster-playlists), and [Kworb/Spotify](https://kworb.net/spotify/songs_2026.html). Existing catalog and QR library attributions: `public/play/catalog-license.txt`, `public/play/qrcode-license.txt`. No audio files are distributed in this repository. Classic legacy catalog references are preserved from the original application; use authorized playback only.

**Twórca / Creator:** [Paul Crow](https://paulcrow.pl/).

## V16 — prywatna analityka / private analytics

`/stats` displays daily anonymous aggregates to the signed-in owner only. Set `QUIZ_STATS_OWNER_EMAIL` as a runtime secret; never commit its value. Public traffic sends only an event, mode and coarse source (X/direct/other) to `/api/usage`; no cookies or visitor identifiers are created for analytics. DNT/GPC are honored. Visits are page openings, not unique humans, and bots/tests may inflate counts. The game remains public; the statistics are not linked from the game. Apply `drizzle/0001_quiz_usage_daily.sql` after the original migration for self-hosting.

Panel `/stats` wyłącznie dla zalogowanego właściciela. Liczniki otwarć, gier, rund, pokojów i wejść z X. Nie zapisujemy identyfikatorów odwiedzających, IP, kodów pokoi ani pełnych adresów. Udostępnij `/play/index.html?utm_source=x`, aby rozpoznać wejścia z X. Otwarcia to nie liczba unikalnych osób. W konfiguracji produkcji ustaw `QUIZ_STATS_OWNER_EMAIL` jako sekret, a lokalnie w nieśledzonym `.dev.vars`. Nie publikuj wartości sekretu.

## V17 — audit fixes / poprawki po audycie

- Bounded recovery of invalid local preferences and history; exclusive mix/family modes.
- Combined catalog: a new cycle starts only after all eligible IDs in the selected pools have been played. No immediate repeat on reshuffle.
- No lost first-room start metric when polling overlaps the response; idle/hidden/finished screens poll less frequently, with immediate synchronization on return. The countdown still runs locally.
- Root URL preserves the coarse X attribution tag; local legacy launcher now runs the current Worker rather than a missing static directory. Both migrations are documented.

Testy regresji obejmują całe cykle łączonych kategorii, uszkodzone preferencje, wyścig pierwszej rundy i rzadsze odpytywanie w tle. Licznik jest prywatny; nie publikujemy żadnych danych z panelu. Dotychczasowe tryby gry i źródła muzyki pozostają bez rozszerzeń.
