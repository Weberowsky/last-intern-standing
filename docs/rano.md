# Rano

**Gra działa od krzesła do plakietki, a prawdziwy zrzut naprawdę kasuje komputer na Fly.** O 1:04 przeszedłem prawdziwe piętro w przeglądarce: zniknął Sprite `intern-2943be73`, po 1,5 s przyszło `404`, a na jego miejsce powstał klon. Do pełnego działania brakuje prawdziwego AI, a do tego potrzebuję Ciebie.

## 1 stycznia wieczorem: wszystko jest publiczne

- Strona: https://boss-bfj3g.sprites.app. Repo: https://github.com/Weberowsky/last-intern-standing.
- Prawdziwy zrzut nr 9 przeszedł przez publiczny adres i link jurora: `404` po 1,6 s, z głosem.
- Limit „raz dziennie” liczy się teraz z adresu gościa (`fly-client-ip`).
- Budzik mistrza dzwoni w sobotę o 8:00. Strona i README nie mówią już „co rano”.
- **Po ostatnim review (gracz, juror, projektant gier):** plakietka nie nazywa już zrzuconego stażysty ostatnim stojącym, serwerownia odświeża się po zrzucie, gra mówi, co uwaga zrobiła z kopią, na prawdziwym piętrze jest podpowiedź, a w kuchni widać prawdziwe szkice mistrza. Juror gra dwa dni próbne (zmierzone 77 s przy szybkim graniu). Sprawdzone zrzutem nr 10 na publicznej stronie.
- Mistrz napisał już 4 szkice do przykładowych wiadomości. Cztery nowe czekają na 8:00.
- **Zostało Filipowi:** post i formularz, do soboty 2 stycznia, 9:00. Teksty w `docs/zgloszenie.md`.

## Zrobione w nocy na 1 stycznia: link dla jurora, tempo, głos

- **Link dla jurora** (`node ops/links.mjs`) prowadzi krótszą drogą: krzesło, poniedziałek, a potem „Skip to Thursday: the real computers”. Zmierzone 57 s przy szybkim graniu. Na dole strony jest ramka „For the judges”. To pierwsza wersja, do obejrzenia razem.
- **Tempo:** widać przycisk „Tap to skip”. We wtorek i środę obie odpowiedzi są od razu. Każdy może po poniedziałku przeskoczyć do czwartku. Cały tydzień bez klikania trwał 131 s. Kto teraz wybiera od razu, kończy w 100 s, a kto pomija przemowy, w 76 s.
- **Ostatnie słowa na prawdziwym piętrze czyta głos.** Dwa prawdziwe zrzuty: tekst po 2,3 i 2,7 s, głos po 3,8 i 5,2 s. Gra czeka na głos najwyżej 3 s od pokazania napisu, potem zostaje sam napis. Wyłącznik: `LIVE_VOICE=false`.
- Ostatnie słowa są za każdym razem o czymś innym, wcześniej Kip powtarzał to samo zdanie.
- **Do sprawdzenia przez Ciebie:** głośność głosu na żywo przy nagranych. Wyrównuje ją kod, ale ja tego nie słyszę.

## Zobacz grę

Serwer powinien jeszcze działać: http://localhost:8797. Jeśli nie, w folderze projektu uruchom:

```
npx vite build web
$env:MODE="fake"; node boss/src/server.ts
```

To wersja z udawanymi komputerami, więc możesz zrzucać bez końca.

Na telefonie w tej samej sieci: zostaw ten serwer włączony, w drugim oknie uruchom `npx vite web --host --port 5180` i otwórz na telefonie adres, który wypisze się przy „Network”. Windows może zapytać o zgodę na dostęp do sieci. Połączenia z telefonu nie sprawdzałem.

Zrzuty ekranu w `docs/noc/`: `b-telefon.jpg`, `b-laptop.jpg`, `b-prawdziwy-zrzut.jpg` (prawdziwe Sprite'y, jeszcze przed poprawkami niżej), a piętra w `d-pietra.png`.

## Co musisz zrobić, w tej kolejności

1. ~~Podłącz OpenRouter.~~ Zrobione 31 grudnia, model: Claude Sonnet 5.6. Wgrywanie: `node ops/up.mjs --ai --own`.
2. ~~Podłącz Deepgram.~~ Zrobione 31 grudnia. Nowe albo zmienione kwestie dogrywa `node ops/voice.mjs`.
3. **Wklej 3–5 prawdziwych wiadomości dla mistrza** i włącz budzik na 8:00: `node ops/morning.mjs on`. Adres panelu pokaże `node ops/links.mjs`. Bez prawdziwego poranka nie możemy napisać, że mistrz pracuje dla Ciebie.
4. **Przeczytaj teksty:** otwórz dwuklikiem `content/review.html`. Najważniejsze jest 306 odpowiedzi (102 nowe są od Dot).
5. **Zagraj raz na prawdziwym telefonie.** Sprawdzałem tylko w Chrome na laptopie.
6. **Zgódź się na publikację:** strona na Fly, repo na GitHubie, kopia na GitHub Pages.

## Zrobione 31 grudnia: film

- **Nowa wersja:** miniatura 3D, 108 sekund, poprawiona po dwóch rundach z agentami w roli widzów, `film/out/ad/ad.mp4`. Plan ujęć jest w `docs/zgloszenie.md`. Stara, rysunkowa: `film/out/film.mp4`.
- Meble, tekstury i próbki orkiestry w nowej wersji są z bibliotek CC0 (Poly Haven, VSCO 2 CE). Spis w `film/ad/README.md`.
- Do filmu poszedł prawdziwy zrzut nr 6: zniknął `intern-b0067076` (Kip II), mistrzem jest Morrow III.
- **Do sprawdzenia przez Ciebie:** dźwięk. Ja go nie słyszę, sprawdziłem tylko głośność i transkrypcję.
- Gra tłumaczy teraz klonowanie: „Meet Kip II, a copy of Kip. You said “Too cold”. The copy took it literally.”
- W grze długa odpowiedź przykrywa teraz tabliczki dni, zamiast chować się pod nimi.

## Zrobione 31 grudnia: Dot

- **Trzecia stażystka, od drugiej gry.** Pierwsza gra zostaje z Kipem i Morrow. W drugiej Dot na pewno zajmuje miejsce jednego z nich, a w kolejnych para jest losowa.
- Ma 102 odpowiedzi, 57 krótszych kwestii, własny rysunek, 11 kwestii narratora, wpisy w pamiętniku i odpowiedzi na prawdziwym piętrze.
- **Do przeczytania:** jej teksty są w `content/review.html` obok pozostałych.
- Żeby zobaczyć ją od razu, zagraj drugi raz w tej samej przeglądarce.

## Zrobione 31 grudnia: pięć nowych pomysłów

- **Co z moim stażystą?** Jeśli Twój stażysta wygra, plakietka prowadzi do jego strony `/i/NUMER`: ilu szefów przeżył, kto spadł zamiast niego, a na końcu kiedy, za co i z jakimi ostatnimi słowami spadł sam. Przy następnej wizycie narrator wie, czy jeszcze stoi.
- **Tajne zakończenie.** Zapadnia otwiera się pod szefem, gdy przez 42 s nie wybierze albo trzy dni z rzędu zrobi na przekór narratorowi. Nagrodą jest siódma plakietka, The Former Boss.
- **Pamiętnik mistrza** pod `/diary` i na piętrze serwerowni. To plik z dysku Sprite'a, odczytany po każdym zrzucie. Są w nim tylko nasze zdania, nigdy wiadomości graczy.
- **Drobiazgi:** stażyści patrzą na dźwignię i na tego, kto mówi, a sąsiad odsuwa się od zapadni.
- **Głosy** są nagrane przez Deepgram Flux: narrator Rufus (wybór Filipa), Kip Jordan, Morrow Sienna, Dot Denise (od 1 stycznia, po uwadze Filipa; na próbkach numer 2). Te trzy wybrałem ja, z pomiarów, bez słuchania. Zmiana głosu: `CAST` w `content/voice.ts`, potem `node ops/voice.mjs`.

Pamiętnik i strony stażystów sprawdziłem na prawdziwym Fly, na zrzucie numer 3. Tajne zakończenie tylko na udawanych komputerach, bo dzieje się na piętrze treningowym.

## Zrobione 31 grudnia: kolejka i limit klonów

- **Kolejka na prawdziwe piętro.** Gdy ktoś jest w środku, dostajesz numer, oglądasz jego zrzut na żywo i możesz wcześniej przygotować wiadomość. Wejdzie sama, gdy przyjdzie Twoja kolej. Na wejście jest 25 s, potem wchodzi następna osoba. Kod jury staje na początku. Sprawdzone w trzech przeglądarkach naraz (`node web/tools/line.mjs <folder>`).
- **Przerwa po zrzucie:** 10 s zamiast 2 minut.
- **Limit klonów nie wymaga już pilnowania.** `boss` sam tworzy czystego stażystę, wgrywa program i przenosi mistrza (12 s na prawdziwym Fly). Za Twoją zgodą ma `sprite.create`, `sprite.exec` i etykietę `intern`. Sprawdziłem: z tą etykietą Fly pozwala mu działać też na sobie, więc przed skasowaniem `boss` chroni tylko nasz kod, który przepuszcza wyłącznie nazwy `intern-*`.
- **Do przemyślenia:** limit 48 zrzutów dziennie (36 dla graczy). Przy kolejce może się skończyć w niecałą godzinę ruchu.

## Stan

| Część | Stan |
|---|---|
| Trening, intro, plakietka, Rehire, reszta strony | gotowe |
| Nowa grafika na wszystkich piętrach | gotowe |
| Prawdziwe kasowanie i klonowanie | działa, 5 zrzutów z rzędu i 1 przez przeglądarkę |
| Zabicie `boss` w trakcie zrzutu | wraca z dwoma stażystami |
| Odpowiedzi AI | działają na prawdziwym piętrze i przy własnym powodzie („Say it your way”) |
| Głosy | nagrane, 650 kwestii, w tym wszystkie odpowiedzi z pięter próbnych. Ostatnie słowa wymyślone przez AI czyta głos na żywo |
| Poranna praca mistrza | działa po ręcznym uruchomieniu, budzik jest wstrzymany |
| Kopia na GitHub Pages | buduje się i działa, z nagraniem prawdziwego zrzutu z AI |
| README | szkic bez linków. Zdanie o pracy co rano będzie prawdą dopiero po punkcie 3 |
| Formularz, post, plan filmu | szkice w `docs/zgloszenie.md` |
| Film | gotowy, 108 s |

**Czasy na Fly:** kasowanie do `404` 1,2–2,8 s, klon 2,3–3,7 s, całość 4–7 s.
**Koszt nocy:** około 3 centy.
**Testy:** 84 z 84. Całą grę obejrzałem na 4 rozmiarach ekranu, a tydzień treningu przeszedłem też samą klawiaturą.

## Poprawione po prawdziwym zrzucie

Strona pod grą pokazywała liczby sprzed zrzutu, a lista serwerów surowe słowa z Fly. Mistrz bez zrzutów miał „0 drops survived”, a szybki gracz mógł trafić na dwie Morrow. Te poprawki sprawdziłem już tylko na udawanych komputerach.

## Moje decyzje, które możesz cofnąć

- Kto od razu przeskoczy na prawdziwe piętro, dostaje stażystę z biura, a na plakietce ma tego, kto naprawdę ocalał.
- Wracający gracz nie słyszy znowu „You will drop Kip”.
- Na kubku Morrow jest „SO?”, bo „WELL?” się nie mieściło.
- W licencji jesteś jako Filip Weber, a commity mają adres noreply.

## Co jeszcze warto wiedzieć

- Na Fly stoją `boss` i dwóch stażystów, strona jest prywatna. Dodatkowy Sprite `g0xucxcf7` powstał przez pomyłkę i skasowałem go za Twoją zgodą.
- W tle działa program, który nie pozwala laptopowi zasnąć (sam kończy po 11 godzinach), i serwer gry na porcie 8797.
- Do grafiki doinstalował się `uv`, program do środowisk Pythona. Twój Python 3.14 jest nietknięty.
