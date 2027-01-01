# Last Intern Standing

**Two AI interns. One trapdoor.**

A personal agent that drafts replies to the messages you avoid. You train it by dropping the worse one through a trapdoor.

![The office](web/public/share/home.png)

**Play it:** https://boss-bfj3g.sprites.app · **Video, 2:11:** [docs/film.mp4](docs/film.mp4)

Two AI interns answer the same awkward message. You drop the worse one through a trapdoor and say why. The survivor is copied, and the copy takes your note far too literally: ask for shorter and you get "N." After three practice days your intern meets the reigning champion on the real floor, where both are agents on their own Fly.io Sprites, answering *your* message. The one you drop is deleted. Whoever is left standing gets the 8:00 shift and drafts replies to the messages left on my desk.

## For judges: two minutes

1. Pull the lever. The chair goes first.
2. Play Monday and Tuesday: on Tuesday you meet the copy that took your note too literally. Then press **Go to the real computers** (through the public link: **Skip to the real computers**). That is where the AI and the deleting are real.
3. Give both interns a message you have been avoiding.
4. Drop the worse reply. The page shows the name of the deleted Sprite and the `404` that follows. The better reply stays: **Open in Gmail** puts it in a new mail.
5. Scroll down. The rest of the page is the rest of the building: live numbers, the server room, and the shelf of former interns.
6. If your intern won, the badge links to its own page. It stays champion until somebody else drops it, and the page says who did and why.

There is also an ending for people who refuse to choose, and a third intern, Dot, who only turns up from your second game on. She has been dropped before.

## What you take home

Choosing the worse of two replies and saying why is also how you tell an assistant what you want. So after every drop the game crosses out your complaint and writes the rule next to it. Drop one, say why, copy the other: every round, it learns how you want to sound. At the end you keep:

- **The reply you kept**, without the intern's signature, in a new Gmail message or on your clipboard. No account is connected. Only the text travels, and you press send.
- **How you want to sound**, for example "No apologies. One warm sentence." One button copies it as instructions for ChatGPT, Claude or any other assistant. Three or four choices are a starting point, not a portrait. It also tells the assistant not to make up facts.

## The champion has a job

This is a personal agent with an unusual hiring process. Every morning at 8:00 the champion wakes up and drafts replies to the messages I left on its desk. I mark each draft as sent, rewritten or binned. Only the counts are public. The messages stay in the `boss` Sprite's database and are never written to an intern's disk, because its copy would inherit them.

## Why it needs Sprites

The joke is the infrastructure.

| In the office | On Fly.io |
|---|---|
| An intern | A Sprite with its own disk, persona and diary |
| The trapdoor | `sprite.destroy`, then waiting for a real `404` |
| "The survivor has been copied" | A checkpoint and a `fork`. The copy wakes up with the champion's diary |
| The champion's memory | One file on its Sprite's disk. `/diary` shows it, read again after every drop |
| The boss | A third Sprite that holds service grants for `intern` Sprites and no Fly token |
| How interns think | The OpenRouter connector, allowed by label, with Claude Sonnet 5.6. No API key on any Sprite |
| The voices | The Deepgram connector on `boss`. All 650 prepared lines were recorded once with Flux voices and saved as files, so practice costs nothing |
| The last words | Written by the intern's own Sprite after you pull the lever, then said aloud by Deepgram while it is still falling. The delete does not wait for the voice. If the voice is late, you read the caption |

Three Sprites is the free plan's limit, so the order matters: the loser has to be gone before the survivor can be copied. If `boss` is killed halfway through, it picks up at the same step and still ends with two interns.

## What's real and what isn't

- **Practice floor (Monday to Wednesday):** all 306 replies were written in advance, so it costs nothing and never fails. One exception: press *Say it your way*, type your own reason, and a model writes the copy that took it literally. If the model does not answer, the nearest ready reason steps in.
- **The real floor:** live. Two Sprites answer, and the one you drop is destroyed. If the floor is busy you see an earlier real drop, labelled *Replay*.
- **The offline build:** `web` can also be built without a server. Any real drop shown there is labelled *Recording*.
- **The 8:00 shift:** a real schedule on `boss`, and the champion really writes the drafts. The kitchen on the page shows one. The first messages on the desk are examples written for it, not my own mail. Nothing is ever sent.
- **The diary:** really a file on the champion's disk, but its sentences were written in advance. The intern adds one after each drop it survives.
- **What you type:** your message is used for the two replies, your own reason for one copy. Neither is stored by the game or shown to anyone else. Both go to the model through OpenRouter.

## Measured

Real drops on 31 December 2026, timed from inside the `boss` Sprite ([raw log](docs/noc/a-dowod.json)):

| Step | Time |
|---|---|
| Destroy the loser, until Fly says `404` | 1.2 to 2.8 s |
| Copy the survivor, until the copy answers | 2.3 to 3.7 s |
| Lever to a full floor again | 4.0 to 6.9 s |

One later drop, right after a deploy, was slower: 5.4 s to `404` and 10.0 s in all.

## Limits

One drop at a time. If somebody is inside, you get a place in line: you see their drop live, and your message can be ready before the door opens. There is a ten-second gap between drops, 48 drops a day with 12 kept for judges, and one real drop per person per day. A fork chain can be 8 levels deep. Before it gets there, `boss` creates a clean Sprite, installs an intern on it and moves the survivor in, which took 12 seconds when I tried it.

Typed reasons are limited to six per person and 200 a day, at a little under a cent each.

Set `AI_ENABLED=false` and the practice floor, the badge and the replays keep working.

## Run it

Node 24, no keys needed:

```sh
npm install
npm run build
MODE=fake node boss/src/server.ts   # http://localhost:8797
npm test
```

`MODE=fake` plays the real floor with pretend computers and says so on screen.

| Folder | What is in it |
|---|---|
| `core/` | The rules: characters, reasons, overcorrection, badge types. No dependencies |
| `content/` | Every prepared line and the tests that keep them honest |
| `intern/` | The agent that runs on an intern's Sprite |
| `boss/` | The site, the real floor's state machine, the morning desk |
| `web/` | The game |
| `ops/` | Scripts that deploy to Sprites, run real drops and crash them on purpose |
| `art/` | Blender scripts that draw the building |

Built during Fly.io Hack-mas. MIT licence. The film also uses CC0 models and surfaces from [Poly Haven](https://polyhaven.com) and CC0 samples from [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE); see [film/ad](film/ad/README.md).
