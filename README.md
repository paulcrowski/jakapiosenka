# Jaka piosenka?

Quiz muzyczny na jeden telefon. Wylosuj utwór, posłuchaj 30 sekund z YouTube i spróbuj zgadnąć tytuł, wykonawcę i rok lub dekadę. Potem odsłoń odpowiedź. Gra miesza listę i przechodzi przez wszystkie utwory przed kolejnym tasowaniem.

## Jak zagrać

Potrzebujesz Node.js i połączenia z internetem. W katalogu głównym uruchom:

```sh
node jaka-piosenka/serve.mjs
```

Na komputerze otwórz [localhost:5173](http://localhost:5173/). Na telefonie podłączonym do tej samej sieci Wi-Fi otwórz adres wypisany przez serwer. Jeśli YouTube zablokuje automatyczny start, dotknij ▶. Jeśli film jest niedostępny, wylosuj inny.

## Gdzie jest kod

- [Lista utworów](jaka-piosenka/dist/songs.js) zawiera ID filmu, tytuł, wykonawcę, rok wydania nagrania i początek fragmentu w sekundach.
- [Logika gry](jaka-piosenka/dist/game.js) obsługuje losowanie, odtwarzanie i odsłanianie odpowiedzi.
- [HTML](jaka-piosenka/dist/index.html) i [CSS](jaka-piosenka/dist/style.css) definiują ekran gry.

Serwer podaje pliki bezpośrednio z `jaka-piosenka/dist/`. Do uruchomienia gry nie trzeba instalować paczek npm ani wykonywać buildu.

## Praca nad projektem

[AGENTS.md](AGENTS.md) i [przewodnik workflow](docs/AGENT_READY_WORKFLOW.md) opisują zakres zmian i weryfikację. Przy aktywnym zadaniu uruchom `npm run gate:local`. Bez pierwszego commita użyj `npm run gate:starter`. Na Windows możesz zastąpić `npm` przez `npm.cmd`.
