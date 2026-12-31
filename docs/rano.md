# Rano

**Gra działa od krzesła do plakietki, a prawdziwy zrzut naprawdę kasuje komputer na Fly.** O 1:04 przeszedłem prawdziwe piętro w przeglądarce: zniknął Sprite `intern-2943be73`, po 1,5 s przyszło `404`, a na jego miejsce powstał klon. Do pełnego działania brakuje prawdziwego AI, a do tego potrzebuję Ciebie.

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

1. **Podłącz OpenRouter (limit 15 $).** Kroki i link są w `docs/noc/a.md`, punkt 1. Potem ja uruchomię `node ops/up.mjs --ai` i porównam modele.
2. **Podłącz Deepgram**, `docs/noc/a.md`, punkt 2. Nagram 4 głosy narratora do wyboru, a potem wszystkie 247 kwestii (ok. 14 700 znaków).
3. **Wklej 3–5 prawdziwych wiadomości dla mistrza** i włącz budzik na 8:00: `node ops/morning.mjs on`. Adres panelu pokaże `node ops/links.mjs`. Bez prawdziwego poranka nie możemy napisać, że mistrz pracuje dla Ciebie.
4. **Przeczytaj teksty:** otwórz dwuklikiem `content/review.html`. Najważniejsze są 204 odpowiedzi.
5. **Zagraj raz na prawdziwym telefonie.** Sprawdzałem tylko w Chrome na laptopie.
6. **Zgódź się na publikację:** strona na Fly, repo na GitHubie, kopia na GitHub Pages.

## Decyzja dla Ciebie: limit klonów

Fly pozwala na 8 poziomów klonów. Gdy wygrywa pretendent, dochodzi jeden poziom, a po ośmiu prawdziwe piętro staje, aż ktoś uruchomi `node ops/fresh.mjs` (32 s, sprawdzone 31 grudnia).

31 grudnia zgodziłeś się, żeby `boss` tworzył Sprite'y. Okazało się, że to nie wystarczy: Fly nie pozwala mu od razu wgrać programu na nowy Sprite. Potrzebuje jeszcze `sprite.exec`, czyli prawa do uruchamiania poleceń na stażystach. Plan w `docs/brief.md` je przewidywał, ale pytałem Cię tylko o tworzenie, więc cofnąłem uprawnienia i czekam na decyzję.

- **Kod jest gotowy**, włącza go `node ops/up.mjs --self-renew`. Testy na atrapie przechodzą. Na prawdziwym Fly sprawdziłem samo tworzenie, bez wgrywania programu.
- **Bez zgody:** uruchamiaj `node ops/fresh.mjs`, gdy `node ops/status.mjs` pokaże poziom 5 lub więcej.

## Stan

| Część | Stan |
|---|---|
| Trening, intro, plakietka, Rehire, reszta strony | gotowe |
| Nowa grafika na wszystkich piętrach | gotowe |
| Prawdziwe kasowanie i klonowanie | działa, 5 zrzutów z rzędu i 1 przez przeglądarkę |
| Zabicie `boss` w trakcie zrzutu | wraca z dwoma stażystami |
| Odpowiedzi AI | czekają na OpenRouter, na razie są gotowe teksty |
| Głosy | czekają na Deepgram, na razie mówi głos przeglądarki |
| Poranna praca mistrza | działa po ręcznym uruchomieniu, budzik jest wstrzymany |
| Kopia na GitHub Pages | buduje się i działa, brakuje nagrania prawdziwego zrzutu z AI |
| README | szkic bez linków. Zdania o OpenRouterze i o pracy co rano będą prawdą dopiero po punktach 1 i 3 |
| Formularz, post, plan filmu | szkice w `docs/zgloszenie.md` |
| Film | niezrobiony, najpierw potrzebne głosy |

**Czasy na Fly:** kasowanie do `404` 1,2–2,8 s, klon 2,3–3,7 s, całość 4–7 s.
**Koszt nocy:** około 3 centy.
**Testy:** 57 z 57. Całą grę obejrzałem na 4 rozmiarach ekranu, a tydzień treningu przeszedłem też samą klawiaturą.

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
- Na początku nocy mój test wysłał przez pomyłkę kilka zapytań do Twojego programu na porcie 8787, więc mógł na chwilę zablokować logowanie PIN-em.
