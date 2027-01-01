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

## Film, 115 sekund

Gotowy plik: `film/out/ad/ad.mp4` (1080p, 24 kl./s, poza gitem). Mniejsza kopia: `film/out/ad/last-intern-standing-720p.mp4`. Jak powstał: `film/ad/README.md`.

| Czas | Obraz |
|---|---|
| 0–25 | Miniaturowe biuro 3D. Kip się przedstawia, ręka w rękawiczce ciągnie dźwignię, Kip leci przez piętra. Tytuł na dachu, „You're the boss.” |
| 25–38 | Mail od Twojego szefa, odpowiedź Kipa, przedstawienie i odpowiedź Morrow |
| 38–46 | Telefon z prawdziwą grą: wybór, powód „Too cold”, Morrow spada do piwnicy w grze, a potem naprawdę |
| 46–57 | Klonowanie: „Morrow was too cold. So the copy is extra warm.” Kip II, kopia Kipa, w szaliku i z karteczką „TOO COLD”. Pasek dni: trzy pierwsze są z góry napisane |
| 57–66 | Czwartek, AI jest prawdziwe: dwóch agentów w kartonach, „so you can't have a favourite”, każdy z własnym Sprite'em |
| 66–76 | Prawdziwa gra na pełnym ekranie: wiadomość od mamy, dwie odpowiedzi, „Drop B” |
| 76–88 | B spada, kabel wciąga jego komputer. „This part is real. We looked for it. It's gone.” Potem prawdziwy ekran gry |
| 88–95 | Prawdziwa gra: zostawiona odpowiedź, klik „Open in Gmail”, karta „How you want to sound”. Przy zwykłej grze regułę dają też poniedziałek i wtorek, w filmie są ustawione |
| 95–107 | Pracę dostaje Morrow: „Answering email.” „No.” Potem pyta widza, jakim jest szefem, i ciągnie dźwignię |
| 107–115 | Spadamy my. Na dole czekają Kip i karton B. Adres i prawdziwa plakietka z gry: „The Former Boss” |

Film sam mówi, co jest inscenizacją, a co prawdą. Poprzednia, rysunkowa wersja (80 s) leży w `film/out/film.mp4`.

Porannej pracy mistrza w filmie nie ma, bo jeszcze się nie odbyła. Kwestia „And the last one standing went to work. For Filip. Every morning.” jest nagrana i czeka na prawdziwy poranek i na Twoją zgodę.
