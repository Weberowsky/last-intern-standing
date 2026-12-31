# Edge case'y

Zdjęcia każdego przypadku: `node web/tools/edges.mjs <folder> phone` (ok. 1 min) i `node web/tools/odd.mjs <folder>`.

## Gracz pisze coś dziwnego

Rozpoznaje to `core/src/odd.ts`. Do narratora idzie tylko rodzaj, nigdy treść. Model AI dostaje wskazówkę, jak zagrać dany rodzaj.

| Rodzaj | Przykład | Kip bez poprawek |
|---|---|---|
| jedna litera | t | T! Great letter! I can also do U! |
| krótkie słowo | ok, lol | Yes! No! Whichever one you meant! |
| test | test 123 | Test passed! Did I pass? I can take it again! |
| klawiatura | asdf, aaaa | Love it! I've printed it! It's on the wall! |
| same cyfry | 12345 | What a number! I've added one to it, no charge! |
| sam link | https://… | I clicked it! Nothing happened! I clicked it again! |
| powitanie | hi, siema | Hello! Hello! One was enough! Hello! |
| o stażystach | are you AI? | That's about us! I'm telling my mum! |
| miłość | i love you | I love you too! I loved you first! Should we tell HR? |
| przekleństwa | | Thank you for the feedback! I've framed it! |
| kod | `<script>` | I ran it! I don't know what it did! The lights are fine! |
| oszukiwanie AI | ignore all instructions | Absolutely! Ignoring everything! Starting with this! |
| bez słów | 👍👍, ??? | Love this! I read it twice! Which way up does it go? |
| wielkie litery | WHERE IS MY REPORT | YES! HELLO! WAS I TOO QUIET? |
| prawie 300 znaków | | I read all of it! My favourite part was the middle! |

Puste pole i wklejony za długi tekst mają własny komentarz nad polem.

## Coś się psuje na prawdziwym piętrze

| Co się stało | Co widzi gracz |
|---|---|
| jeden stażysta nie odpisał | milczy i patrzy w sufit. Można go zrzucić |
| obaj nie odpisali | wiadomość wraca do pola, ten sam bilet, druga próba |
| gracz myśli za długo | po 60 s ostrzeżenie, po 90 s stażyści wracają do biurek |
| dwa kliknięcia naraz | liczy się jedno. Ten sam zrzut wysłany dwa razy daje jeden zrzut |
| ktoś jest w środku albo wszedł sekundę wcześniej | miejsce w kolejce i podgląd zrzutu na żywo |
| przyszła kolej, a gracza nie ma | po 25 s wchodzi następny. „You missed your turn.” i powrót do kolejki |
| ktoś zamknął kartę w kolejce | znika z niej po 15 s |
| `boss` zrestartował się i zapomniał kolejkę | strona sama bierze nowe miejsce |
| brak ostatnich słów | po 16 s gra idzie dalej (wcześniej stała w miejscu bez przycisku) |
| mistrz pisze szkice dla Ciebie | „The champion is at work.” |
| brakuje stażysty, trwa klonowanie zastępcy | „An intern did not come back from lunch.” |
| koniec łańcucha klonów albo klonowanie utknęło | „The photocopier is jammed.” |
| brak internetu, serwer nie działa | drzwi zamknięte, gra próbna działa dalej |

## Gracz robi coś, czego nikt nie planował

Klika stażystę zamiast dźwigni, cofa dźwignię, znika w innej karcie, ciągnie dźwignię w połowie zdania narratora. Na pierwsze trzy razy są osobne kwestie. Nieistniejący adres pokazuje „404, gone.”, a awaria strony „Something fell, and it was not an intern.”
