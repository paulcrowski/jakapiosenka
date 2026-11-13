# Jaka piosenka?

Prosty quiz na jeden telefon. Losuj, odwróć telefon na czas słuchania i odsłoń odpowiedź po fragmencie. Lista miesza się w przeglądarce; utwory nie powtarzają się przed przejściem całej listy.

Uruchom lokalnie z Node.js: `node serve.mjs`. Otwórz `http://localhost:5173/` albo na telefonie użyj adresu wypisanego przez serwer (w tej samej sieci Wi-Fi). YouTube wymaga połączenia z internetem. Jeśli przeglądarka zablokuje automatyczny start, dotknij ▶ w odtwarzaczu.

Lista jest w `dist/songs.js`: ID filmu z YouTube, tytuł, wykonawca, rok wydania nagrania i początek fragmentu w sekundach. Jeśli YouTube zablokuje osadzanie filmu, gra pozwala przejść do innego utworu.
