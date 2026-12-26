# Jawab: design

Status: draft, waiting for approval
Track: Stop Procrastinating ("Build an agent that gets everyday tasks done for you")
Deadline: 30 Dec 2026, 00:00 IST

## Problem

Getting something repaired means finding shops, calling several, and asking each the same questions, often in a language you don't speak well. People put it off. A chatbot can write a script, but it can't make the calls.

**Jawab ("answer"): say what you need once. It finds nearby shops, calls them, and shows you their answers side by side.**

Two tests every feature must pass:
1. Using it is much less work than making the calls yourself.
2. It does something a chatbot can't.

## Decided by the user

- The app finds nearby shops itself, using rating, distance and reviews.
- It calls them and shows results on a dashboard.
- The agent states the query first. The user expects most shopkeepers to answer when it does. This has not been tested.
- Solo build.

## Goals

- One sentence (voice or text) leads to a comparison of real call results.
- The main flow works end to end on a public link.
- Calls work in several Indian languages.

## Non-goals

- Booking, payment or negotiating.
- Categories beyond home repair: AC, electrician, plumber.
- User accounts.

## Must not happen

- A stranger uses the public link to ring real shops on our credits.
- The agent pretends to be human, invents an answer, or gives a shop the user's name or number.
- A guessed or missing price is shown as a real quote.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **A. Sarvam Voice Agents for calls (proposed)** | Managed calling, transcripts and extracted answers. Least to build. Needs KYC for a rented number. |
| B. Own pipeline (LiveKit/Pipecat + Saaras + 105B + Bulbul) | More control, but turn-taking and phone setup are too risky before the deadline. |
| C. Browser-only simulated calls | No KYC, but it doesn't do the real task. Kept as the backup for A. |

## Flow

1. **Ask.** User speaks or types: "AC repair near Indiranagar tomorrow, under ₹800". Saaras transcribes speech. Sarvam 105B extracts service, area, time, budget and notes. Missing service or area gets one follow-up question.
2. **Find.** Server queries Google Places Text Search for name, phone, rating, review count and location. Shops without a phone number are dropped.
3. **Rank.** Default "Best match" weighs rating by review count, so 4.6 with 300 reviews beats 5.0 with 2, then lowers the score with distance. User can sort by rating, distance or reviews instead.
4. **Confirm.** Top 4 are preselected. User can change them, then taps "Call these 4" once.
5. **Call.** One Instant Outbound request per shop, with the request passed as agent variables.
6. **Collect.** Sarvam's webhook returns status, transcript and extracted answers. A call that fails, is busy or isn't answered is replaced by the next ranked shop, up to 6 attempts per request.
7. **Compare.** Dashboard updates as calls finish, then shows a recommendation with its reason. User taps to call the chosen shop.

## Call script

Opening, in the shop's likely language: query first, AI disclosure straight after.

> "Namaste, AC repair ke liye call kiya hai. Main ek customer ki AI assistant hoon. Kal koi aa sakta hai?"

Questions, in priority order:
1. Do you serve this area, and can someone come at the requested time?
2. What is the visit charge?
3. Roughly what would the repair cost? (Optional: "we'll tell you after seeing it" is a valid answer.)

Rules: short turns, one question at a time; switch language if the shopkeeper does; end politely if asked; never commit to a booking; say "I'll check with the customer" when unsure.

Extracted variables: `available`, `earliest_time`, `visit_charge`, `price_estimate`, `price_note`, `callback_requested`. Unknown stays empty and shows as "Not given".

## Dashboard

```
AC repair · Indiranagar · tomorrow · under ₹800     3 of 4 done
BEST  CoolCare     4.6 (312)  1.2 km  Visit ₹300  Tomorrow 11 am  [Call]
      Sri AC Works 4.4 (128)  0.8 km  Visit ₹200  Tomorrow 4 pm   [Call]
      FixIt        4.5 (90)   2.1 km  No answer
      Metro AC     4.2 (201)  1.9 km  Calling now
```

- Row states: queued, calling, answered, no answer, busy, failed.
- Opening a row shows the transcript and which line each answer came from.
- Past requests are listed. Works on mobile first.

## Sarvam products, each with a real job

| Product | Job |
|---|---|
| Voice Agents | Makes the calls |
| Saaras (`saaras:v4`) | Spoken request to text |
| Sarvam 105B (`sarvam-105b`) | Understands the request, explains the recommendation |
| Sarvam Prism (`sarvam-prism`) | Scores how well each shop's answer meets the request |
| Bulbul (`bulbul:v4-flash`) | Reads the result aloud in the user's language |

Voice Agents, Saaras and 105B come first. Prism and Bulbul are added after the main flow works.

## Build choices (builder's calls)

- Next.js and TypeScript, deployed on Vercel. All keys stay on the server.
- Upstash Redis for requests, call status and results. Dashboard polls every 2 seconds.
- Google Places content is not stored, except place IDs. Shop details are fetched again when shown. Google attribution is displayed.
- Webhook URL carries a secret token. Unknown attempt IDs are rejected, and repeated deliveries are ignored.
- Starting language comes from the shop's state, and the user can change it.
- At most 4 calls at once, matching the pay-as-you-go limit.

## Safety

- **Demo mode is the default on the public link.** Search results are real, but calls go only to an allowlist of consenting testers' numbers, and the screen says so.
- **Live mode** needs a passcode and only calls between 9 am and 7 pm.
- Daily call cap across the whole app.
- Do-not-call failures are shown as "Couldn't call" and never retried.

## Risks

| Risk | Response |
|---|---|
| KYC not approved by the end of 27 Dec | Demo the same agent in the browser with Sarvam's Web SDK, with a tester as shopkeeper |
| Hackathon credits don't cover calls or number rental | Ask on Discord before buying; same browser backup |
| Shops hang up or give no price | Query-first opening; compare visit charge and time; try the next shop |
| Google billing setup is blocked | Small hand-collected sample list, clearly labelled as sample data |

## Milestones

- **26 Dec:** public repo with first commit; KYC and Google Cloud started.
- **27 Dec:** agent configured and tested; request, search and ranking work.
- **28 Dec:** calls, webhook and dashboard work end to end; deployed.
- **29 Dec:** more languages, README, demo video, final submission.

## Done when

- A new visitor can go from one sentence to a filled comparison on the public link in demo mode.
- At least one real phone call, or the browser backup, appears in the demo video.
- Unanswered calls and missing prices display correctly.
