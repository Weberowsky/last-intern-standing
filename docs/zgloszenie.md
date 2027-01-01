# Zgłoszenie: szkice

Strona i repo są publiczne od 1 stycznia. Post i formularz wysyła Filip.

## Formularz: opis

> A personal agent that drafts replies to the messages you avoid. You train it by dropping the worse one through a trapdoor: two agents on their own Sprites answer your message, you say what is wrong with one, and its Sprite is destroyed for good. You leave with a reply you can open in Gmail and a description of how you want to sound. Whoever is left standing gets the 8:00 shift and drafts replies to the messages on my desk.

Dopisek o partnerze, jeśli w formularzu jest na to miejsce:

> The narrator, the interns and everybody who writes to you speak through the Deepgram connector (Flux voices): 650 lines, recorded from inside a Sprite that never sees the key. On the real floor the last words are written and spoken live, while the intern is falling.

Budzik na 8:00 jest włączony od 1 stycznia, a pierwsze wiadomości na biurku to przykłady, nie prawdziwa poczta Filipa. README mówi to wprost.

## Formularz: pola

Przeczytane na stronie 1 stycznia, nic nie wysłałem. Termin: sobota 2 stycznia, 9:00 w Warszawie.

| Pole | Co wpisać |
|---|---|
| Imię, e-mail | Ty. Osobne pole, jeśli konto na Fly ma inny e-mail |
| Nazwa agenta | Last Intern Standing |
| Co robi (1–2 zdania) | opis wyżej |
| Jakie connectory | OpenRouter, Deepgram |
| Publiczne repo na GitHubie | https://github.com/Weberowsky/last-intern-standing |
| Link do dema (publiczny) | link dla jurora: `node ops/links.mjs` |
| Link do posta z oznaczeniem @flydotio | X, Bluesky, LinkedIn albo Reddit |
| Coś jeszcze dla jury (nieobowiązkowe) | tekst niżej |

> The demo link carries a judge code: you go to the front of the line, and the one-drop-a-day rule does not apply to you. Play Monday and Tuesday, then go to the real computers, where the AI and the deleting are real. About two minutes. Technical notes are at the bottom of the page. Video: https://github.com/Weberowsky/last-intern-standing/blob/agents/night/docs/film.mp4

Linku dla jurora nie wklejaj do posta. Do posta idzie zwykły adres strony.

## Post na X

> Two AI interns answer the email you're avoiding.
>
> Drop the worse one through a trapdoor. On the real floor, that deletes its actual computer.
>
> You leave with a reply you can send.
>
> What kind of boss are you? https://boss-bfj3g.sprites.app
>
> Built on @flydotio Sprites for Hack-mas

## Film, 131 sekund

Gotowy plik: `film/out/ad/ad-loop.mp4` (1080p, 24 kl./s, poza gitem). Mniejsza kopia: `film/out/ad/last-intern-standing-720p.mp4`. Jak powstał: `film/ad/README.md`.

| Czas | Obraz |
|---|---|
| 0–12 | Mail, na który nie chcesz odpisywać. Kip, agent AI, odpisuje fatalnie: „Absolutely! So sorry I didn't offer first…” |
| 12–26 | „This is a lever.” Kip spada, przepraszając. „Too many sorrys.” Na żółtej karcie zarzut zostaje przekreślony i zmienia się w „No apologies” |
| 26–31 | Tytuł na dachu i napis „Two AIs answer your email. You drop the worse one.” |
| 31–40 | „That was practice. Kip is back. Same email. Second opinion.” Morrow: „No. Best, M.” |
| 40–64 | Telefon z prawdziwą grą: „Too cold”. Kopia Kipa jest aż za ciepła. Druga zasada: „One warm sentence”. Potem pętla: „Drop one. Say why. Copy the other. Every round, it learns how you want to sound.” |
| 64–74 | „Practice is over. Both are back. This time, one stays gone.” Kartony, każdy z własnym Sprite'em |
| 74–90 | Prawdziwa gra: wiadomość od mamy, obie odpowiedzi czytane na głos, „Drop B”, „Too many sorrys. Again.” |
| 90–99 | B spada, kabel wciąga jego komputer. „Really deleted. We looked for it. It's gone.” |
| 99–105 | „The last one standing gets the job. Answering email.” Morrow: „No.” |
| 105–116 | „She already did.” Prawdziwa gra: zostawiona odpowiedź, „Open in Gmail”, gotowy mail (narysowany, napis to mówi), potem karta stylu: „Give them to ChatGPT or Claude. Now it knows what annoys you.” |
| 116–131 | „What kind of boss are you?” Morrow ciągnie dźwignię i spadamy my. Adres, „Leave with a reply you can send” i plakietka „The Former Boss” |

Karta stylu na końcu jest nagrana w prawdziwej grze z zarzutami, które padają w filmie: „Too many sorrys” i „Too cold”. W grze z 31 grudnia trening miał inne zarzuty, a ten prawdziwy („Too many sorrys”) jest ten sam. Głosy czytające odpowiedzi w scenie z grą są dograne.

Film sam mówi, co jest inscenizacją, a co prawdą. Poprzednia, rysunkowa wersja (80 s) leży w `film/out/film.mp4`.

Porannej pracy mistrza w filmie nie ma, bo jeszcze się nie odbyła. Kwestia „And the last one standing went to work. For Filip. Every morning.” jest nagrana i czeka na prawdziwy poranek i na Twoją zgodę.
