# Tor D: grafika

Stan: nowe tło jest gotowe na wszystkich piętrach, w mieście i pod ziemią. Pliki leżą w `web/public/art/deep/`, a ich położenie opisuje `manifest.json`.

## Do obejrzenia rano

- `d-pietra.png`: wszystkie piętra obok siebie
- `d-budynek.png`: cały biurowiec
- `d-miasto.png`: kadr z intra, biurowiec wciśnięty między kamienice
- `d-kadr-gra.png`, `d-kadr-ladowanie.png`: jak to wygląda na laptopie

## Co poprawiłem na piętrach

- **5:** cienie na ścianie miały ząbki, papiery na biurku były czarną plamą. Rury są stalowe, nie pomarańczowe.
- **4:** tabliczka „0 days since audit” nachodziła na okno, księgowa siedziała w powietrzu. Ma stołek. Wykres jest czerwony.
- **3:** okno nachodziło na tablicę, kwiat stał za człowiekiem z ręką w górze, ludzie przy stole nie mieli krzeseł. Założyciel dostał twarz, a agenda treść.
- **2:** kable przecinały napis „Server room”. Teraz idą za tablicą.
- **1:** kucharka ma różową bluzkę, bo pomarańczowy jest tylko do klikania.
- **Piwnica:** regał wisiał w powietrzu, teraz stoi na podłodze i ma 8 pustych etykiet. Materace wyglądały jak pancerniki, zrobiłem je od nowa. Kreski na murze były za mocne.
- **Wszędzie:** większe napisy na tabliczkach, kołnierze tam, gdzie rura wchodzi w ścianę, linia pod każdym stropem. Przez dziury nie widać już obciętych lamp z piętra niżej. Szyby są równo, jedna pod drugą.

## Moje decyzje

- Ludzie, materace i nowe pudło są osobnymi obrazkami. Każdy człowiek ma drugą wersję z głową odwróconą w drugą stronę. Kubka w górze nie ma, trzeba by narysować nową rękę.
- Pod piwnicą jest tylko płyta, a ziemię widać z warstwy miasta. Wersja z własną ziemią to `floor-ground-solid.webp`.
- Za biurowcem dodałem drugi rząd kamienic, bo w intrze stał sam w szerokiej dziurze.
- Kontury mebli są cieńsze niż 2 px z briefu (około 1,2 px), tak samo jak na wybranym wzorcu. Postacie mają pełną grubość, więc odcinają się od tła.

## Co jest słabsze od wzorca

- Na łączeniu pięter widać skok perspektywy w szybie: nad linią patrzysz w dół, pod linią w górę. Każde piętro ma własną kamerę. Podczas spadania tego nie widać, przy spokojnym przewijaniu trochę tak.
- Ziemia pod miastem jest płaska, tylko z cieniami i kropkami.
- Ludzie mają tylko odwrócenie głowy, bez innych póz.
- Małych napisów, na przykład „Not yours” na lodówce, na telefonie nie da się przeczytać.
- Obrazki do udostępniania (`share/`) są bez hasła, ale tabliczki pięter zostały.

## Jak wyrenderować od nowa

W Git Bash, w folderze `art/blender`. Python 3.13 jest osobno w `.venv`, systemowego 3.14 nie ruszałem. Doinstalowałem `uv` (program do środowisk Pythona).

```
PY=.venv/Scripts/python.exe
$PY tower.py all      # wszystkie piętra, około 4 minuty; jedno piętro: tower.py f3
$PY townrender.py     # kamienice
$PY earth.py          # ziemia
$PY comp.py           # kontury, cienie, kropki
$PY export.py         # WebP i manifest do gry
$PY check.py          # sprawdza przezroczystość i wymiary gotowych plików
$PY sheet.py          # obrazy do docs/noc
$PY share.py          # obrazki do udostępniania
```

Nowe środowisko od zera: `uv venv --python 3.13 .venv`, potem `uv pip install --python .venv/Scripts/python.exe -r requirements.txt`.
