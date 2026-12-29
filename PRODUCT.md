# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two groups matter equally (confirmed 28 Dec 2026):

- **People in India with something broken at home**, usually on a phone, often more comfortable in a language other than English. They want someone to come, at a fair price, without ringing around.
- **Hackathon judges and social media visitors**, who should get the idea within seconds and want to look around.

## Product Purpose

Say what needs repairing once. Jawab finds nearby shops, phones them, asks each the same questions, and shows the answers side by side with one suggestion. It works when using it is much less effort than making the calls yourself.

## Positioning

Jawab makes the phone calls. A chatbot can write what to say, but it can't ring four shops and come back with their answers.

## Operating Context

Two pages. The front page is only for asking: a visitor speaks or types a request, checks the details Jawab filled in, picks shops, and watches the calls, one step at a time. Everything there is to explore lives at `/how-it-works`. Calls take minutes, so progress must be easy to follow and must survive a reload.

## Capabilities and Constraints

- Services: AC repair, electrician, plumber. Nothing else yet.
- A request needs a PIN code or the person's location, because many cities have areas with the same name.
- Requests in Indian languages, typed or spoken. The reason can be read aloud in 11 languages.
- Up to 4 calls at once and up to 6 shops tried per request.
- The visitor chooses who is rung, and the screen always says which it is: nobody (a practice run with made-up answers), their own phone (once, with a passcode) or the shops for real (9 am to 7 pm, with a different passcode).
- Jawab asks a shop once for a lower price. It doesn't book or pay, and never gives a shop the person's name or number.
- Shop details come from Google Maps, must be credited, and are not stored.
- Sarvam products: Voice Agents make the calls, Saaras v4 turns speech into text, Sarvam 105B reads the request, Prism scores the answers, Sarvam Translate puts the reason in the person's language, Bulbul v4 Flash reads it aloud.

## Brand Commitments

The name: Jawab, जवाब ("answer"). Nothing else about the earlier look is binding (confirmed 28 Dec 2026).

## Evidence on Hand

No testimonials, user numbers or time-saved figures exist. Don't invent any. Sample requests, shops and conversations may be written for demonstration, and must be labelled as samples.

## Product Principles

1. Show the calls happening. That is what makes Jawab different.
2. An unknown answer is shown as unknown, never guessed.
3. The visitor always knows whether real phones are ringing.
4. Every language gets equal care.
5. Exploring never costs anything: samples run without calls or accounts.

## Accessibility & Inclusion

Works by keyboard, by touch and with a screen reader. Text meets WCAG AA contrast. Reduced motion is respected. Layouts hold in every Indian script, including right to left.
