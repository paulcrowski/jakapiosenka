# Archived Task

Closed At: 2026-11-13T12:34:50.877Z
Result: PASS
Source File: tasks/todo.md

# Current Task

Task ID: 2026-11-13-publiczne-repo
Task Date: 2026-11-13
Task Status: ACTIVE

## Tryb pracy
RUNTIME_FIX

Uzasadnienie trybu:
Task utworzony przez task lifecycle.

## Cel / Outcome
Udostępnić grę klubowi w publicznym repozytorium GitHub.

## Kryteria sukcesu
- Publiczne repozytorium z README i sprawdzonym kodem gry.

## Priorytet / Blocker
Największy blocker teraz: Udostępnić grę klubowi w publicznym repozytorium GitHub.
Dowód blockera: polecenie użytkownika i aktualny task
Czy ten task rusza blocker: TAK
Jeśli NIE, powód: NOT_APPLICABLE
Dlaczego mimo to robimy teraz: nie dotyczy
Warunek powrotu do blockera: nie dotyczy

## Kontekst dla agenta
Moduł: Gra i publikacja
Tryb zmiany: code-change
Maksymalny zakres plików: allowlista z taska
Dozwolone pliki do zmiany:
- README.md
- .gitignore
- jaka-piosenka/dist/game.js
- tasks/todo.md
- tasks/archive/**
Kontrakty do przeczytania: AGENTS.md oraz tylko potrzebne docs dla tego taska
Pliki zakazane: wszystko poza allowlistą
Czego nie ruszać: pliki poza zakresem

## Zakres
Moduł: Gra i publikacja
Pliki: README.md, .gitignore, jaka-piosenka/dist/game.js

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
Root cause: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter. przez agenta.
Dowód: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter. przed finalnym PASS.
Aktualny flow: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter., jeśli dotyczy.

## Granice
Moduły dotknięte: Gra i publikacja
Kontrakty dotknięte: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter., jeśli dotyczy.
Poza zakresem: wszystko poza allowlistą.

## Kontrakt
INPUT: polecenie użytkownika i pliki z allowlisty.
SUCCESS: spełnione kryteria sukcesu.
ERRORS: brak dowodu, zmiana poza scope albo failujące gate'y.
STATUSES: PASS / FAIL.
SIDE EFFECTS: tylko zmiany w plikach z allowlisty.
LOGS: komendy weryfikacyjne.
TESTS: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter. przed końcem taska.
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
State machine: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter., jeśli dotyczy.
Error classification: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter., jeśli dotyczy.
Idempotency: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter., jeśli dotyczy.
Single-flight: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter., jeśli dotyczy.
Worker lock: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter., jeśli dotyczy.
Circuit breaker: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter., jeśli dotyczy.
Backpressure: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter., jeśli dotyczy.
UI truth: Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter., jeśli dotyczy.
Observability: komendy weryfikacyjne jako dowód.

## Code Structure Guard
Czy dotykamy pliku >300 LOC?
NIE

Jeśli TAK:
Plik: brak
LOC: brak
Dlaczego zmiana trafia tutaj: brak
Czy plik ma wiele odpowiedzialności: brak
Minimalny fix: brak
Czy potrzebne wydzielenie odpowiedzialności: brak
Ryzyko: brak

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
Test logiki w Node VM (pusta lista, odtworzenie i wynik, blad YouTube, timeout); HTTP GET strony i zasobow; npm run gate:starter.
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
Co zmieniono: README dla klubu, obsluga pustej listy i reguly ignorowania lokalnej paczki oraz metadanych Sites.
Jak sprawdzono: PASS w Node VM, HTTP i gate:starter. Build zbedny: serwer podaje pliki bezposrednio.
PASS / FAIL: PASS
Ryzyka: odtwarzanie na prawdziwym telefonie nie bylo sprawdzane.
Follow-up: brak.


