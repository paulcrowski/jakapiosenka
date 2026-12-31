# Instrukcje dla agentów

To jest główny punkt wejścia. Z polecenia użytkownika ustal oczekiwany wynik, kryteria sukcesu i ograniczenia. Sprawdź stan projektu, nazwij najważniejszą przeszkodę i wybierz najmniejszą zmianę, która przybliża wynik.

Aktualna gra V17 w `site/` obsługuje jeden telefon oraz wspólne pokoje TV i 2–8 telefonów. `jaka-piosenka/` to wersja historyczna. Zachowuj szybki start, QR, prywatne klucze graczy i brak teledysku na TV; pliki audio użytkownika pozostają lokalne. Przed zmianą aktualnej gry uruchom w `site/` `npm test`, `npm run typecheck` i `npm run build`. Nie zapisuj produkcyjnych kluczy, danych pokoi ani identyfikatora projektu Sites w publicznym repozytorium.

## Tryby pracy

| Tryb | Kiedy użyć | Limit zmiany |
| --- | --- | --- |
| `MINIMAL_FIX` | Drobna poprawka bez zmiany kontraktu | 3 pliki, 50 linii |
| `CONTENT_FIX` | Tekst lub statyczny wygląd | 3 pliki, 80 linii |
| `RUNTIME_FIX` | Zachowanie aplikacji, integracja, dane lub stan | 12 plików, 250 linii |
| `STRUCTURE_FIX` | Zmiana granic kodu lub workflow | 12 plików, 250 linii |
| `FEATURE` | Nowe zachowanie | 12 plików, 250 linii |
| `AUDIT` | Diagnoza | 0 plików projektu |

## Przebieg zadania

1. Agent tworzy zadanie przez `npm run task:new`. Wpisuje wynik, warunek zaliczenia, dowód najważniejszej przeszkody i listę dozwolonych plików. Użytkownik podaje cel w zwykłym języku.
2. Przy drobnej zmianie wystarczy przyczyna i najbliższy test. Przy zmianie zachowania, struktury lub integracji opisz kontrakt, przypadki błędów i sposób sprawdzenia wyniku przed kodowaniem. Szczegóły są w [przewodniku workflow](docs/AGENT_READY_WORKFLOW.md).
3. Zmieniaj tylko pliki z listy. `audit-only` dopuszcza wyłącznie formularz i archiwum danego zadania. Zmiany pod `artifacts/` wymagają `release-build` i wpisu na liście. Pomysły odłożone zapisz w [ParkingLot.md](ParkingLot.md), jeśli warto do nich wrócić.
4. Uruchom najmniejszy test potwierdzający wynik, a następnie odpowiednią bramkę opisaną w [README](README.md). Przed zamknięciem zapisz komendy, wynik i pozostałe ograniczenia w `tasks/todo.md`. Jeżeli w zadaniu przewidziano commit lub PR, użyj kolejności z README. Zamknij zadanie przez `npm run task:close -- --result PASS` lub `FAIL`.

Jeśli brakuje danych do bezpiecznej zmiany, zapisz brakujący dowód i najmniejszy sposób jego zebrania. Przy integracji z YouTube sprawdź ścieżkę sukcesu, brak piosenek oraz błędy zewnętrzne adekwatne do wybranej integracji. Dla operacji sieciowych określ limit czasu i zachowanie po błędzie.

W raporcie podaj zmienione pliki, wynik weryfikacji i otwarte decyzje. Po korekcie, która ujawnia powtarzalny problem, dopisz regułę zapobiegawczą w [tasks/lessons.md](tasks/lessons.md).
