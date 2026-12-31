# Tor A: Sprite'y, boss i stażyści

Stan z 31 grudnia, ok. 1:15 w nocy.

## Wynik

**Zrzut działa na prawdziwych Sprite'ach.** Od pociągnięcia dźwigni do gotowego nowego stażysty mija 4–7 sekund.

| Krok | Czas |
|---|---|
| kasowanie, aż Fly odpowie `404` | 1,2–2,8 s |
| klon: od polecenia do pierwszej odpowiedzi | 2,3–3,7 s |
| całość od dźwigni | 4,0–6,9 s |
| odpowiedź stażysty bez AI, gdy wszyscy spali | 0,9 s |

Surowe dane: `a-dowod.json`.

| Co | Gdzie sprawdzone |
|---|---|
| Kasowanie, `404`, checkpoint, klon, rozmowa z klonem | prawdziwe Sprite'y |
| Pięć zrzutów z rzędu bez pomocy, w tym trzy razy wygrywa pretendent | prawdziwe Sprite'y |
| Zabicie `boss` w środku zrzutu (4 różne kroki) kończy się dwoma stażystami | prawdziwe Sprite'y. Wszystkie kroki, przed i po wywołaniu: tryb fake |
| Limit 8 poziomów klonów | prawdziwe Sprite'y, ale z pomocą skryptu z komputera (niżej). Bez pomocy: tylko fake |
| Poranna praca mistrza i to, że wiadomość nie trafia na dysk stażysty | prawdziwe Sprite'y, `node ops/privacy.mjs` |
| Limity dzienne, przerwa, link jury, bilet 90 s | tylko testy |
| Odpowiedzi z AI | **niesprawdzone**, brak klucza. Są gotowe teksty |
| Strona pod publicznym adresem | **niesprawdzone**, adres jest prywatny |

## Co musisz zrobić

1. **Podłącz OpenRouter.** Fly nie pokazuje go na liście gotowych konektorów na tym koncie, więc użyj „Custom API”:
   https://fly.io/dashboard/filip-weber/sprites/connectors/new?type=custom_api
   - nazwa: `openrouter`
   - adres: `https://openrouter.ai/api/v1`
   - klucz w nagłówku `Authorization`, przedrostek `Bearer`
   - dostęp: **Sprite Labels** = `intern`. Pole „Name Prefix” zostaw puste.

   Potem: `node ops/up.mjs --ai`. Inny model: `--model=anthropic/claude-haiku-5.5`. Domyślny to `anthropic/claude-sonnet-5.6`.
2. **Podłącz Deepgram:** https://fly.io/dashboard/filip-weber/sprites/connectors/new?type=deepgram&sprite=boss
   Dostęp: **Sprite Labels** = `boss`. Link może sam wpisać nazwę Sprite'a jako przedrostek. Usuń go, zostaw etykietę.
   Potem: `node ops/voice.mjs` (próbki 4 głosów), a po wyborze `node ops/voice.mjs all NAZWA`.
3. **Wklej 3–5 wiadomości dla mistrza.** Adres panelu pokaże `node ops/links.mjs`. Musisz być zalogowany do Fly.
4. **Włącz budzik na 8:00:** `node ops/morning.mjs on`. Teraz istnieje, ale jest wstrzymany.
5. **Przed upublicznieniem** wejdź raz na stronę w przeglądarce i uruchom `curl -s http://127.0.0.1:8081/headers` w `boss` (`fly sprites exec -s boss -- curl -s http://127.0.0.1:8081/headers`). Znajdziesz tam nazwę nagłówka z adresem gościa. Podaj ją: `node ops/up.mjs --ip-header=NAZWA`. Bez tego limit „raz dziennie” opiera się na ciasteczku i łatwo go obejść. Limit dzienny działa zawsze.

## Skrypty

Uruchamiaj z głównego folderu. Używają Twojego logowania w `fly`, nie zapisują tokenów.

| Polecenie | Co robi |
|---|---|
| `MODE=fake node boss/src/server.ts` | lokalny serwer, http://127.0.0.1:8797, panel `/desk/dev`, kod jury `judge` |
| `npm run build`, potem `node ops/up.mjs` | wdraża wszystko: boss + dwóch stażystów. Można powtarzać |
| `node ops/up.mjs --reset` | to samo i czyści zrzuty, liczby i wiadomości. Zrób to po testach |
| `node ops/status.mjs` | kto stoi, poziom klonów, limity, koszt |
| `node ops/links.mjs` | prywatne linki: strona, jury, panel. Nie wklejaj ich publicznie |
| `node ops/drops.mjs 5` | pięć prawdziwych zrzutów |
| `node ops/drops.mjs --crash=FORK` | zabija `boss` w trakcie i sprawdza, czy wrócił |
| `node ops/fresh.mjs` | zaczyna łańcuch klonów od zera, ok. 32 s |
| `node ops/morning.mjs on/off/test` | budzik mistrza |
| `AI_ENABLED=false node ops/up.mjs` | wyłącza prawdziwe piętro, gra solo zostaje. Włączasz przez `AI_ENABLED=true` |

## Otwarte sprawy

- **Limit klonów obsługuje `boss`.** Na poziomie 7 sam tworzy czystego stażystę. Włącza to `node ops/up.mjs --self-renew` (już włączone, zostaje na koncie). `node ops/fresh.mjs` wymusza to od razu.
- **Tworzenie z wnętrza Sprite'a, sprawdzone na Fly:** `POST http://sprite.internal/v1/sprites/control/create` z polem `name`. Z polem `id`, jak w przykładzie `sprite-env`, Fly sam wymyśla nazwę. Nowy Sprite dostaje tylko etykiety, które ma twórca (`labels_not_held`). Pole `services` jest zabronione (`provider_params_not_allowed`), dlatego potrzebne jest `sprite.exec`. W `control/exec` pole `env` jest po cichu ignorowane, a argument może mieć 8000 znaków, ale nie 16 000, więc program idzie w kawałkach po 4000. Szybkie tworzenie i kasowanie w kółko nabija limit 10 uruchomionych Sprite'ów (`org_limit_exceeded`) na kilka minut, dlatego nieudana instalacja jest ponawiana na tym samym Sprite'cie.
- **Klon nie dziedziczy limitu wydatków.** Z wnętrza Sprite'a nie da się go ustawić. Chroni nas to, że stażystów budzi tylko `boss`, śpią po 30 s, a `boss` ma limit 2 $. `ops/up.mjs` ustawia limit stażystom, którzy akurat stoją.
- **Fly odpowiada `200`, nie `204`,** gdy kasuje `boss`. Strona ma pokazywać prawdziwą liczbę z danych.
- `404` widziane przez `boss` to odpowiedź na próbę uruchomienia skasowanego Sprite'a, bo z wnętrza nie ma zwykłego `GET`. Z zewnątrz `GET` też za każdym razem dał `404`.
- Kto czyści ciasteczka, może zajmować piętro po 90 s. Odpowiedzi AI są ograniczone do 120 dziennie (150 z jurą).

## Co poszło nie tak

- Przy próbie tworzenia Sprite'a z wnętrza `boss` powstał przypadkowy `g0xucxcf7`. Skasowała go główna sesja za Twoją zgodą. Odebrałem `boss` prawa `sprite.create` i `sprite.exec`.
- Po zabiciu `boss` w kroku klonowania piętro stanęło: Fly odpowiadał `402`, choć klon już istniał. Naprawione i sprawdzone ponownie na prawdziwych Sprite'ach.

## Decyzje

- Stażyści po uśpieniu nie zapisują pamięci na dysk (`auto_idle: warm`), żeby Twoja wiadomość nie została tam przypadkiem.
- Treść wiadomości znika z bazy `boss` zaraz po oznaczeniu, a nieoznaczona przy pierwszym szkicowaniu po 48 godzinach.
- Kod jury i adres panelu są tylko w ustawieniach usługi na `boss`, nie w repozytorium.
