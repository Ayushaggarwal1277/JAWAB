# Jawab (जवाब)

Say what you need repaired. Jawab finds nearby shops, calls them in their language and compares their answers.

Built for the Sarvam Year-End Hackathon 2026, Stop Procrastinating track.

**Try it:** https://jawab-lac.vercel.app (a practice run, so no phone rings)
**See how it works:** https://jawab-lac.vercel.app/how-it-works

## Why

Getting an AC fixed means finding shops, calling several and asking each one the same questions, so people put it off. Jawab makes those calls.

## How it works

1. **Ask.** Say or type what's broken, in your own language. Add a PIN code or use your location, because many cities have areas with the same name.
2. **Pick.** Jawab lists nearby shops from Google Maps, ranked by rating, number of reviews and distance.
3. **Call.** A voice agent phones the shops you picked, up to 4 at once, and asks if they can come, when, and what it costs, then asks once for a lower price. If a shop doesn't answer, or gives no clear answer, Jawab tries the next one.
4. **Compare.** The answers appear side by side as calls finish. Jawab suggests the best fit and can read the reason aloud.

## Sarvam products

| Product | Job |
|---|---|
| Voice Agents | Phones the shops and collects their answers |
| Saaras v4 | Turns a spoken request into text |
| Sarvam 105B | Reads the request and picks out the facts |
| Sarvam Prism | Scores how well each shop's answers meet the request |
| Sarvam Translate | Puts the reason for the suggestion in your language |
| Bulbul v4 Flash | Reads that reason aloud |

## Who gets called

The visitor chooses before any call starts:

| Choice | Who is rung | Needs |
|---|---|---|
| Nobody | Nobody. The answers are made up | Nothing |
| My phone | The visitor's own phone, once, so they can answer as the shop | `DEMO_PASSCODE` |
| These shops, for real | The shops, between 9 am and 7 pm | `LIVE_PASSCODE` |

A choice only appears once its passcode is set. `CALL_MODE=simulate`, the default in development, switches both kinds of real call off.

A visitor's number is used to place that one call and is never saved. Jawab rings a phone at most 3 times a day, counted with a scrambled form of the number.

Each visitor also has a daily limit, set in `src/lib/limits.ts`, so one person can't use up everyone's searches or calls. Only a scrambled form of their address is kept, and it is deleted two days after their last request.

The screen always says which mode is on. The reason for a suggestion is built from the shop's own answers, and a translation containing a number the shop never gave is thrown away.

## Status

- [x] Understand a request in Indian languages, typed or spoken
- [x] Find and rank nearby shops
- [x] Call shops, collect their answers and compare them
- [x] Suggest a shop and read the reason aloud
- [x] Public demo link
- [ ] Demo video

## Run it

Needs Node.js 22 or later.

```bash
npm install
cp .env.example .env.local   # then add your Sarvam and Google Places keys
npm run dev
```

Try it:

```bash
curl -X POST http://localhost:3000/api/parse \
  -H "Content-Type: application/json" \
  -d '{"text": "Indiranagar mein kal AC repair chahiye, 800 se kam"}'
```

Run the tests with `npm test`.

## Checks and releases

GitHub Actions runs lint, tests and a full build side by side on every pull request and every push to `main` (`.github/workflows/`). If they pass on `main`, the site is published to Vercel and checked.

Publishing needs three repository secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`. Without them, only the checks run. To hold releases, set the repository variable `PAUSE_DEPLOY` to `true`. The app's own keys stay in Vercel and are never needed on GitHub.
