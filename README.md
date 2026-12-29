# Jawab (जवाब)

**Say what's broken once, in your own language. Jawab phones nearby repair shops, asks when they can come and what they charge, and compares their answers.**

- **Try it:** https://jawab-lac.vercel.app (a practice run needs no sign-up, and no phone rings)
- **Watch the demo:** https://youtu.be/CN3FfThdTgg (a full test call, with the maker playing the shopkeeper and private details blurred)
- **See how it works:** https://jawab-lac.vercel.app/how-it-works

Built for the Sarvam Year-End Hackathon 2026, Stop Procrastinating track.

## The problem

Getting a tap, an AC or a switch fixed usually means calling shop after shop and asking the same questions: can you come, when, and how much? Many small repair shops take work only by phone, so there is no price or time to look up online. It's a dull job, so people put it off.

Jawab is for anyone who needs an AC mechanic, an electrician or a plumber and would rather not make those calls.

## How it works

1. **Ask.** Say or type the problem in your own language. Add a PIN code or use your location, because many cities have areas with the same name.
2. **Pick.** Jawab lists nearby shops from Google Maps, ranked by rating, number of reviews and distance. You choose which ones to call.
3. **Call.** A voice agent phones up to 4 shops at once. It says it is an AI assistant, asks which language suits the shop, and finds out if they can come, when, and what they charge. Then it politely asks once for a lower price. If a shop doesn't answer, Jawab tries the next one.
4. **Compare.** The answers appear side by side as the calls finish. Jawab suggests the best fit, gives the reason in your language and can read it aloud. You can also read each call.

Jawab never books anything. You call the shop you like.

```mermaid
flowchart LR
    A[Your request,<br>spoken or typed] -->|Saaras v4| B[Text]
    B -->|Sarvam 105B| C[Service, place,<br>time, problem]
    C -->|Google Places| D[Nearby shops]
    D -->|Voice Agents| E[Phone calls]
    E --> F[Each shop's answers]
    F -->|Sarvam Prism| G[Best fit]
    G -->|Sarvam Translate| H[Reason in<br>your language]
    H -->|Bulbul v4 Flash| I[Read aloud]
```

## Does it work with real shops?

Yes. In its first live calls, one electrician asked to speak Hindi, so Jawab switched, and the visit charge came down from ₹250 to ₹200.

Those calls also changed the product. Jawab now opens in Hindi, unless the request came in another Indian language, and asks the shop which language it prefers.

## Sarvam products used

| Product | What it does here |
|---|---|
| Voice Agents | Phones the shops, talks to them and collects their answers |
| Saaras v4 | Turns a spoken request into text |
| Sarvam 105B | Reads the request and picks out the service, place, time and problem |
| Sarvam Prism | Scores how well each shop's answers meet the request |
| Sarvam Translate | Puts the reason for the suggestion in your language |
| Bulbul v4 Flash | Reads that reason aloud |

## Who gets called

You choose before any call starts, and the screen always says which one is on:

| Choice | Who is rung |
|---|---|
| **Nobody** | No one. It's a practice run with made-up answers, open to everyone |
| **My phone** | Your own phone, once, so you can answer as the shop. Needs a passcode |
| **These shops, for real** | The shops you picked, only between 9 am and 7 pm. Needs a passcode |

## Built to be fair to shops and visitors

- **Honest calls.** The agent says it is an AI assistant, and tells the shop that the call is not a booking.
- **Calling hours are enforced.** The server checks the time in India before every call to a shop.
- **Private.** Jawab never gives a shop your name or number. If you ring your own phone, that number is used for the one call and Jawab doesn't save it.
- **Short memory.** Jawab deletes requests and answers after 7 days.
- **No invented prices.** The suggestion is built from the shop's own answers. A translation containing a number the shop never gave is thrown away.
- **Daily limits.** Each visitor has a limit, so one person can't use up everyone's searches or calls.

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Zod, Upstash Redis, Google Places API and Vercel.

| Folder | What's inside |
|---|---|
| `src/app` | The two pages, their styles and the API routes |
| `src/components` | The board, the shop picker, the call screen and the other parts of the page |
| `src/lib` | Reading requests, finding and ranking shops, placing calls, suggesting a shop, limits and storage |
| `tests` | Automated tests for all of the above logic |

## Run it yourself

Needs Node.js 22 or later.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Add your own Sarvam and Google Places keys to `.env.local`, which is never committed. `.env.example` explains every setting. In development no phone rings unless you change that yourself.

Check that it can read a request:

```bash
curl -X POST http://localhost:3000/api/parse \
  -H "Content-Type: application/json" \
  -d '{"text": "Indiranagar mein kal AC repair chahiye, 800 se kam"}'
```

Run the tests with `npm test`.

## Checks and releases

GitHub Actions runs lint, tests and a full build on every pull request and every push to `main`. If they pass on `main`, the site is published to Vercel and checked. The app's keys stay in Vercel and are never needed on GitHub.

## What it can't do yet

- It covers AC repair, electricians and plumbers only.
- It finds shops through Google Maps, so a shop that isn't listed there won't appear.
- It doesn't book. The final call is yours.
