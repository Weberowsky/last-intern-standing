# Rano

Gra działa od krzesła do plakietki, w nowym stylu z głębią na wszystkich piętrach. Prawdziwe piętro działa na razie na udawanych komputerach, bo stażyści nie mają jeszcze modelu. Do tego potrzebuję Ciebie.

## Zobacz grę (2 minuty)

W folderze projektu:

```
npx vite build web
$env:MODE="fake"; node boss/src/server.ts
```

Potem otwórz http://localhost:8797.

Na telefonie w tej samej sieci: zostaw ten serwer włączony, w drugim oknie uruchom `npx vite web --host --port 5180` i otwórz na telefonie adres, który się wypisze przy „Network”. Windows może zapytać o zgodę na dostęp do sieci. Tego połączenia nie sprawdzałem.

Zrzuty bez uruchamiania: `docs/noc/b-telefon.jpg`, `b-laptop.jpg`, `b-prawdziwe-pietro.jpg`, a same piętra w `d-pietra.png`.

## Co musisz zrobić Ty

1. **Podpiąć OpenRouter** do Fly (limit 15 $). Bez tego nie ma prawdziwych odpowiedzi ani testu modeli.
2. **Podpiąć Deepgram.** Potem jednym poleceniem nagram 4 głosy narratora do wyboru, a po Twoim wyborze wszystkie 197 kwestii (około 8 200 znaków).
3. **Przeczytać teksty:** otwórz `content/review.html` dwuklikiem. Najważniejsze są 204 odpowiedzi.
4. **Zagrać raz na prawdziwym telefonie.** Sprawdzałem tylko w Chrome na laptopie, w rozmiarach telefonu.
5. **Zgodzić się na publikację:** strona na Fly, repo na GitHubie, kopia na GitHub Pages.

## Co działa

| Część | Stan |
|---|---|
| Trening pon.–śr., krzesło, intro, plakietka, Rehire | gotowe |
| Nowa grafika, ludzie patrzą na spadającego, podpisane pudła | gotowe |
| Reszta strony: księgowość, serwerownia, kuchnia, piwnica | gotowe |
| Teksty: 204 odpowiedzi, 92 kwestie narratora | gotowe, czekają na Twoje czytanie |
| Prawdziwe piętro w przeglądarce | działa na udawanych komputerach |
| Prawdziwe Sprite'y | tor A jeszcze testuje, wynik dopiszę niżej |
| Głosy | skrypt gotowy, czeka na Deepgram. Do tego czasu mówi głos przeglądarki |
| Kopia na GitHub Pages | buduje się i działa. Brakuje nagrania prawdziwego zrzutu |
| README | szkic, brakuje linków |
| Film, post, formularz | niezrobione |

Sprawdzone: cała gra na 4 rozmiarach ekranu, cały tydzień samą klawiaturą i z ograniczonym ruchem. Przy procesorze zwolnionym czterokrotnie typowa klatka trwa 16,7 ms, a najdłuższa około 100 ms, w chwili kliknięcia.

## Moje decyzje, które możesz cofnąć

- Kto od razu przeskoczy na prawdziwe piętro, dostaje stażystę z biura. Na jego plakietce jest ten, kto naprawdę ocalał.
- Wracający gracz nie słyszy znowu „You will drop Kip”.
- Na kubku Morrow jest „SO?”, bo „WELL?” się nie mieściło.
- W licencji jesteś jako Filip Weber, a commity mają adres noreply.

## Co się działo na Fly

- W nocy przez pomyłkę powstał dodatkowy Sprite `g0xucxcf7`. Skasowałem go za Twoją zgodą. Poza nim kasujemy tylko `intern-*`.
- Pełny zrzut na prawdziwych Sprite'ach trwał około 4 s: skasowanie z potwierdzonym 404 to 1,2 s, kopia 1,2 s. Pomiary są w `docs/noc/a-dowod.json`.

## Działa w tle na laptopie

Uruchomiłem program, który nie pozwala laptopowi zasnąć (sam kończy po 11 godzinach), oraz serwery gry na portach 5173 i 8797. Port 8787 należy do Twojego innego programu i go nie ruszam. Na początku nocy mój test wysłał tam przez pomyłkę kilka zapytań, więc mógł na chwilę zablokować logowanie PIN-em.
