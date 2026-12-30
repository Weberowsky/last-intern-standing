# Tor C: teksty

**Stan:** wszystko napisane, testy przechodzą. Teraz czas na Twoje czytanie.

## Jak czytać

1. Otwórz dwuklikiem `content/review.html` (działa też na telefonie, wystarczy wysłać sobie ten jeden plik).
2. Przy każdym tekście: **Zostaw**, **Popraw** albo **Wyrzuć**. Oceny zapisują się same w tej przeglądarce.
3. **Eksportuj zmiany** kopiuje listę zmian. Wklej ją Claude na czacie.

Dla Claude: zapisz listę do pliku, potem `node content/apply-review.ts plik.json`, `node --test content/test/content.test.ts` i `node content/tools/build-review.ts`. Wyrzucony tekst zostaje w grze, aż powstanie nowy, żeby nie było pustego dymku. Lista takich tekstów to `content/to-rewrite.json`.

## Decyzje

- **Narrator ma 92 kwestie, a plan mówił o około 60.** Trzeba było pokryć każdy dzień, posłuszeństwo i nieposłuszeństwo oraz sześć potrójnych powodów. W jednej grze słychać około 35. Jeśli to za dużo do nagrania, wyrzuć na stronie przeglądu te słabsze.
- **Warianty tego samego momentu losują się po równo,** więc druga gra brzmi inaczej. Dlatego wzorcowa kwestia, np. „You will drop Kip. Everyone drops Kip.”, nie pada za każdym razem.
- **Trzy razy ten sam powód** jest możliwe dla wszystkich sześciu powodów, odkąd trzecia opcja w grze może powtórzyć wcześniejszy powód.
- **Rok 1959** wraca w każdym tekście z przypisami. To celowy żart.
- **Odpowiedź „404.”** (Morrow, 200 dolarów) to żart dla jury: 200 i 404 to kody odpowiedzi serwera.
- Pisownia „apologise” zostaje, bo tak jest w Twoich wzorcach.

## Czego test nie sprawdzi

- Czy tekst jest śmieszny i czy „jedno ludzkie zdanie” (zasada po „Too cold”) naprawdę brzmi ludzko.
- Czy narrator mieści się w 4 sekundach. Pilnuję najwyżej 12 słów, ale prawdziwy czas pokaże dopiero nagranie.
