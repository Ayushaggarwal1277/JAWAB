# Two pages: one to use Jawab, one to understand it

Approved by the user on 29 Dec 2026.

**Why:** a tester clicked the playing sample before the form and didn't know what it was for. People who want a repair need a short path. Judges and curious visitors want to look around. One page was doing both jobs.

**Goals:** ask in one screen, one step at a time, and a separate place to see how it works.
**Not goals:** new services, new call behaviour, a different look. The Ludo board stays.

## Approaches

| Approach | Trade-off |
|---|---|
| **Form at `/`, everything else at `/how-it-works` (chosen)** | Judges need one click for the sample round |
| One page with calmer corners | Still two jobs on one page |
| Explainer at `/`, form at `/ask` | An extra click for people with a repair, who can also miss what they need on a start page |

## Front page

- A top bar with the name, four steps (Ask, Pick, Calls, Answer) and a link to `/how-it-works`.
- **Ask:** the request box, a large Speak button, location, Find shops, then three examples. Plain board corners, with nothing playing.
- **Pick:** what Jawab understood, with "Change request", then the best six shops and a button for the rest.
- **Calls and Answer:** the lanes, then the suggestion, with "New request" at the end.
- `?job=` still brings a request back after a reload. `?say=` fills in the request box.

## How it works

The sample round, the sample calls, the six steps, the 12 languages and a last invitation to ask. "Try this sentence" opens the front page with that sentence filled in.

## Build order

1. Top bar, steps and the two boards
2. Step-by-step front page
3. `/how-it-works`
4. Walk both pages at six screen sizes with fake services, then show the user before merging

## Added the same day: a PIN code or a location is required

Asked for by the user, because many cities have areas with the same name.

- The form needs a PIN code unless the person shares their location. One written in the sentence counts, in any Indian script.
- The search is centred on the PIN code. If the area named is somewhere else, Jawab says the two may not match.
- With a location shared, an area named in the sentence means the nearest one of that name.
- When only a PIN code is given, the agent reads it to the shop digit by digit.
