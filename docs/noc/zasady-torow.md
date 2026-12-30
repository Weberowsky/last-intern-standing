# Zasady dla torów A, B, C, D

Najpierw `CLAUDE.md` i całe `docs/brief.md`. Wspólny kontrakt to `core/src/`.

- Jeden katalog roboczy, jeden branch `agents/night`. Nie przełączaj brancha, nie rób `stash`, `reset` ani `checkout` na cudzych plikach.
- Każdy tor rusza tylko swoje foldery: **A** `boss/`, `intern/`, `ops/`; **B** `web/` (bez `web/public/art/deep/`); **C** `content/`; **D** `art/`, `web/public/art/deep/`. `core/` zmienia tylko tor B (główna sesja). Potrzebujesz zmiany w `core/`? Napisz do `main`.
- Commit tylko własnych ścieżek: `git add <ścieżki> && git commit -m "..." -- <ścieżki>`. Gdy jest `index.lock`, poczekaj 2 s i spróbuj ponownie. Opis po angielsku, na końcu linia `Claude-Session: https://claude.ai/code/session_01WtXn3N4hSsytY2wKkscw6y`.
- Zależności: Node 24, TypeScript uruchamiany bezpośrednio (`node plik.ts`, importy z `.ts`, tylko składnia do wymazania: bez enum i parameter properties). Nowej paczki npm nie dodawaj bez pytania `main`, bo wszyscy mają jeden lockfile.
- Żadnych kluczy w plikach. Bez push, bez publikowania, bez płacenia.
- Zrzuty ekranu rób skryptem z `playwright-core` (`chromium.launch({ channel: 'chrome', headless: true })`). Nie używaj wspólnego MCP chrome-devtools.
- Nie zabijaj cudzych procesów. Porty: A 8797 i 8798 (8787 zajmuje inny program Filipa, nie ruszać), B 5173, C 5190, D 5195.
- Problemy i decyzje zapisuj krótko w `docs/noc/<tor>.md` (po polsku, prosto). `docs/rano.md` składa główna sesja.
- Do Filipa nie pisz pytań. Podejmij rozsądną decyzję, zapisz ją i idź dalej.
