# Jaka piosenka?

Prosty quiz na jeden telefon. Losuj i odwróć telefon na czas słuchania. Po sygnale możesz powtórzyć ten sam fragment, otworzyć zgadywanie dla całego stołu przyciskiem **Przejmij rundę** lub odsłonić odpowiedź.

W trybie **Dzieci kontra rodzice** wybierzcie dekadę rodziców. Gra na zmianę losuje K-pop i utwory z tej dekady. W pierwszej parze rund każda ekipa zaczyna w swojej kategorii, a w drugiej w kategorii drugiej ekipy. Kolejka przesuwa się po odsłonięciu odpowiedzi.

Uruchom lokalnie z Node.js: `node serve.mjs`. Otwórz `http://localhost:5173/` albo na telefonie użyj adresu wypisanego przez serwer (w tej samej sieci Wi-Fi). YouTube wymaga połączenia z internetem. Jeśli przeglądarka zablokuje automatyczny start, dotknij ▶ w odtwarzaczu.

Lista w `dist/songs.js` zawiera 600 utworów, po 100 na dekadę od lat 70. do 2020–2029, oraz 59 utworów K-pop. `dist/polish.js` zawiera Polskie hity. Miks łączy te pule. Każdy wpis zawiera ID filmu z YouTube, tytuł, wykonawcę, rok wydania nagrania i początek fragmentu w sekundach. Jeśli YouTube zablokuje osadzanie filmu, gra pozwala przejść do innego utworu.

Metadane pochodzą z [YouTube Music Hits](https://huggingface.co/datasets/akbargherbal/youtube-music-hits) na podstawie Wikidata oraz [Songseeker Hitster Playlists](https://github.com/andygruber/songseeker-hitster-playlists). Informacja o licencji drugiego zbioru znajduje się w `dist/catalog-license.txt`.
