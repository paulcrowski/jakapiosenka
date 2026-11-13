# Archived Task

Closed At: 2026-11-13T12:29:29.722Z
Result: FAIL
Source File: tasks/todo.md

# Current Task

Task ID: 2026-11-13-przygotowanie-workflow
Task Date: 2026-11-13
Task Status: ACTIVE

## Tryb pracy
STRUCTURE_FIX

Uzasadnienie trybu:
Task utworzony przez task lifecycle.

## Cel / Outcome
Przygotować katalog do przewidywalnej pracy z agentem przed implementacją gry.

## Kryteria sukcesu
- Bramka startera przechodzi w katalogu projektu

## Priorytet / Blocker
Największy blocker teraz: Przygotować katalog do przewidywalnej pracy z agentem przed implementacją gry.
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
- AGENTS.md
- README.md
- package.json
- .gitignore
- ParkingLot.md
- docs/AGENT_READY_WORKFLOW.md
- tasks/lessons.md
- scripts/**
- workflow/import-boundaries.json
- tasks\todo.md
- tasks/archive/**
Kontrakty do przeczytania: AGENTS.md oraz tylko potrzebne docs dla tego taska
Pliki zakazane: wszystko poza allowlistą
Czego nie ruszać: pliki poza zakresem

## Zakres
Moduł: workflow
Pliki: AGENTS.md, README.md, package.json, .gitignore, ParkingLot.md, docs/AGENT_READY_WORKFLOW.md, tasks/lessons.md, scripts/**, workflow/import-boundaries.json

## Reprodukcja / dowód problemu
Katalog główny zawierał tylko podkatalog z konfiguracją hostingu. Brakowało instrukcji dla agenta, rejestru zadań, komend workflow i historii Git.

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
Brak workflow przed rozpoczęciem prac nad grą. Przeniesiono z cleanWorkflow cykl zadania i bramki, a sprawdzanie startera działa także bez Git.

## Granice
Moduły dotknięte: workflow
Kontrakty dotknięte: do uzupełnienia, jeśli dotyczy.
Poza zakresem: wszystko poza allowlistą.

## Kontrakt
INPUT: polecenie użytkownika i pliki z allowlisty.
SUCCESS: spełnione kryteria sukcesu.
ERRORS: brak dowodu, zmiana poza scope albo failujące gate'y.
STATUSES: PASS / FAIL.
SIDE EFFECTS: tylko zmiany w plikach z allowlisty.
LOGS: komendy weryfikacyjne.
TESTS: do uzupełnienia przed końcem taska.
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
- [x] Sprawdzić stan obu katalogów i zależności skryptów.
- [x] Wprowadzić instrukcje, cykl zadania i bramkę startera.
- [x] Uruchomić bramkę startera.
- [ ] Potwierdzić działanie zakresu w repozytorium testowym. Git zatrzymał się na inicjalizacji.

## Weryfikacja
`npm.cmd run gate:starter` — PASS dla aktywnego zadania. Brak wykrytego kodu aplikacji. Kontrola importów wyłączona do czasu ustalenia struktury aplikacji.

Fixture Git i test scope — niezweryfikowane. `git init` zwrócił 128, ponieważ środowisko nie pozwoliło Git zapisać pliku konfiguracji. Test zakresu nie wystartował. Oba tymczasowe katalogi zostały usunięte.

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
Co zmieniono: dodano instrukcje, cykl zadań i bramki cleanWorkflow dopasowane do projektu bez kodu aplikacji.
Jak sprawdzono: bramka startera PASS. Bramki Git i odrzucenie zmiany spoza zakresu pozostają niezweryfikowane z powodu blokady zapisu konfiguracji Git.
PASS / FAIL: FAIL
Ryzyka: `gate:local` i `gate:pr` wymagają repozytorium z pierwszym commitem. Hooki i CI są do skonfigurowania.
Follow-up: po wyborze stosu dopiąć rzeczywiste lint, typecheck, test i build oraz ustalić granice importów. Przy uruchomieniu gry pozostają decyzje o źródle listy piosenek i prezentacji wyniku.

Stan przy zamknięciu: podczas końcowego odczytu w katalogu były już pliki aplikacji w `jaka-piosenka/` i osobne archiwum witryny. Powstały poza tym zadaniem. Bramkę startera uruchomiono przed ich zauważeniem. Aplikacji nie sprawdzano. README opisuje podłączenie faktycznych źródeł do bramki. Usunięto regułę ignorowania `dist/`, ponieważ znajdują się tam pliki aplikacji.
