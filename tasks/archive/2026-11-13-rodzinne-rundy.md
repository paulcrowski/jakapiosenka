# Archived Task

Closed At: 2026-11-13T14:10:37.533Z
Result: PASS
Source File: tasks/todo.md

# Current Task

Task ID: 2026-11-13-rodzinne-rundy
Task Date: 2026-11-13
Task Status: ACTIVE

## Tryb pracy
FEATURE

Uzasadnienie trybu:
Task utworzony przez task lifecycle.

## Cel / Outcome
Powtórka, sygnał końca, przejęcie rundy i rodzinne kategorie

## Kryteria sukcesu
- Powtórka zachowuje kartę
- Sygnał kończy odsłuch, a przejęcie udostępnia zgadywanie wszystkim bez odsłaniania.
- Polskie hity i tryb rodzinny losują z właściwych pul.

## Priorytet / Blocker
Największy blocker teraz: Powtórka, sygnał końca, przejęcie rundy i rodzinne kategorie
Dowód blockera: polecenie użytkownika i aktualny task
Czy ten task rusza blocker: TAK
Jeśli NIE, powód: NOT_APPLICABLE
Dlaczego mimo to robimy teraz: nie dotyczy
Warunek powrotu do blockera: nie dotyczy

## Kontekst dla agenta
Moduł: workflow
Tryb zmiany: code-change
Maksymalny zakres plików: allowlista z taska
Dozwolone pliki do zmiany:
- jaka-piosenka/dist/game.js
- jaka-piosenka/dist/index.html
- jaka-piosenka/dist/style.css
- jaka-piosenka/dist/polish.js
- jaka-piosenka/dist/songs.js
- jaka-piosenka/dist/catalog-license.txt
- jaka-piosenka/serve.mjs
- jaka-piosenka/README.md
- tasks/todo.md
- tasks/archive/**
Kontrakty do przeczytania: AGENTS.md oraz tylko potrzebne docs dla tego taska
Pliki zakazane: wszystko poza allowlistą
Czego nie ruszać: pliki poza zakresem

## Zakres
Moduł: workflow
Pliki: jaka-piosenka/dist/game.js, jaka-piosenka/dist/index.html, jaka-piosenka/dist/style.css, jaka-piosenka/dist/polish.js, jaka-piosenka/dist/songs.js, jaka-piosenka/dist/catalog-license.txt, jaka-piosenka/serve.mjs, jaka-piosenka/README.md

## Reprodukcja / dowód problemu
Task utworzony z polecenia użytkownika albo przez zamknięcie poprzedniego taska.

## Escalation
Czy brakuje danych do bezpiecznej zmiany?
NIE

Jeśli TAK:
Brakujące dane: brak
Czego nie da się potwierdzić: brak
Ryzyko kodowania teraz: niskie po utrzymaniu scope locka
Najmniejszy następny krok: wykonać najmniejszą zmianę z allowlisty

## Klasyfikacja
REQUIRED

Uzasadnienie:
Zmiana jest wymagana dla aktualnego stanu workflow.

## Diagnoza
Root cause: koniec odtwarzania prowadzi tylko do przycisku odsłonięcia. Wybór kategorii wskazuje jedną pulę.
Dowód: stan guessing w game.js i losowanie z wartości pola catalog.
Aktualny flow: losowanie, odtwarzanie, zgadywanie, odpowiedź.

## Granice
Moduły dotknięte: workflow
Kontrakty dotknięte: do uzupełnienia, jeśli dotyczy.
Poza zakresem: wszystko poza allowlistą.

## Kontrakt
INPUT: wybór kategorii i dekady, przyciski odsłuchu, przejęcia i odpowiedzi.
SUCCESS: powtórka zachowuje kartę i kolejkę. W trybie rodzinnym pula zmienia się co rundę, a dzieci i rodzice mają pierwszą próbę w obu pulach.
ERRORS: niedostępny film można pominąć bez zmiany kolejki ekip. Blokada Web Audio nie blokuje gry.
STATUSES: PASS / FAIL.
SIDE EFFECTS: tylko zmiany w plikach z allowlisty.
LOGS: komendy weryfikacyjne.
TESTS: przejść cykl czterech rund, powtórkę, przejęcie, odsłonięcie, pominięcie i błąd odtwarzania. Sprawdzić metadane polskich klipów.
DONE: review ma konkretny wynik.

## Failure modes
Timeout: przerwać i pokazać ostatni bezpieczny stan.
Null/missing data: nie zgadywać, użyć ESCALATION.
Invalid schema: nie dotyczy, chyba że task dotyka danych.
Duplicate request: sprawdzić idempotencję, jeśli task ma side effecty.
Concurrent request: nie dotyczy, chyba że task dotyka runtime.
Partial write: nie zostawiać pustego sukcesu.
Worker crash: nie dotyczy, chyba że task dotyka workera.
Retry loop: nie dodawać retry bez klasyfikacji błędów.
Provider unavailable: nie dotyczy, chyba że task dotyka providera.

## Guard Scope
REQUIRED GUARDS:
- trzymać się allowlisty.
- uruchomić testy wskazane w tasku.

NICE_TO_HAVE GUARDS:
- pomysły poza zakresem zapisać do ParkingLot.md.

OVERBUILD GUARDS:
- nie tworzyć nowego subsystemu bez osobnego taska.

ParkingLot.md updated:
NOT_NEEDED

## Runtime guards
State machine: do uzupełnienia, jeśli dotyczy.
Error classification: do uzupełnienia, jeśli dotyczy.
Idempotency: do uzupełnienia, jeśli dotyczy.
Single-flight: do uzupełnienia, jeśli dotyczy.
Worker lock: do uzupełnienia, jeśli dotyczy.
Circuit breaker: do uzupełnienia, jeśli dotyczy.
Backpressure: do uzupełnienia, jeśli dotyczy.
UI truth: do uzupełnienia, jeśli dotyczy.
Observability: komendy weryfikacyjne jako dowód.

## Code Structure Guard
Czy dotykamy pliku >300 LOC?
TAK

Jeśli TAK:
Plik: jaka-piosenka/dist/game.js
LOC: około 305
Dlaczego zmiana trafia tutaj: nowe akcje zależą od stanu odtwarzacza i bieżącej rundy.
Czy plik ma wiele odpowiedzialności: obsługuje ekran, kolejki i YouTube.
Minimalny fix: zachować istniejące punkty wejścia do rundy i do odtwarzania.
Czy potrzebne wydzielenie odpowiedzialności: katalog Polskie hity jest osobnym plikiem.
Ryzyko: powtórka nie może zmienić puli, karty ani kolejki ekip.

## GOD_FILE_CHECK
Wymagane, jeśli plik >500 LOC.

Plik: brak
LOC: brak
Obecne odpowiedzialności: brak
Czy task dokłada nową odpowiedzialność: brak
Minimalny fix bez rozbicia: brak
Małe wydzielenie odpowiedzialności: brak
Ryzyko minimalnego fixu: brak
Ryzyko wydzielenia: brak
Rekomendacja: brak

## Dependency Direction Guard
Czy zmiana odwraca zależność?
NIE

Czy Business Logic importuje UI/DB/framework?
NIE

Czy adapter przecieka do core?
NIE

## Change Isolation
Ile modułów dotyka zmiana: jeden wskazany obszar.
Czy to naturalne: tak.
Czy da się ograniczyć zmianę do jednego kontraktu: tak.

## Plan
- [ ] Przeczytać pliki z allowlisty.
- [ ] Wykonać najmniejszą bezpieczną zmianę.
- [ ] Uruchomić weryfikację.

## Weryfikacja
Komendy:
npm.cmd run gate:local oraz próba stanów gry przez node --input-type=module.
Expected result: PASS.

## Definition of Done
- [ ] test PASS
- [ ] build PASS albo NOT_NEEDED z uzasadnieniem
- [ ] brak ERROR w logach
- [ ] zmiana nie wychodzi poza zakres
- [ ] brak refaktoru przy okazji
- [ ] failure modes obsłużone
- [ ] brak silent fallbacków
- [ ] brak empty success
- [ ] UI truth zachowane, jeśli dotyczy
- [ ] dependency direction zachowany
- [ ] brak cyklicznych zależności
- [ ] duże pliki nie zostały powiększone bez uzasadnienia
- [ ] implementowano tylko REQUIRED GUARDS

## Review / Wyniki
Co zmieniono: powtórka i sygnał końca, przejęcie rundy, 28 polskich hitów oraz naprzemienne rundy rodzinne.
Jak sprawdzono: scenariusz Node zaliczył cykl czterech rund, sygnał w symulacji Web Audio, powtórkę, przejęcie, pominięcie, błąd i pusty katalog. YouTube oEmbed zwrócił metadane dla 28 polskich klipów. npm.cmd run gate:local przeszło dla plików zadania z jawną listą zakresu, bo pełny katalog roboczy zawiera artefakty wcześniejszego importu. Build nie jest potrzebny: strona statyczna.
PASS / FAIL: PASS
Ryzyka: głośność sygnału na telefonie zależy od ustawień przeglądarki i urządzenia.
Follow-up: brak.
