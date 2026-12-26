# Jawab (जवाब)

Say what you need repaired. Jawab finds nearby shops, calls them in their language and compares their answers.

Built for the Sarvam Year-End Hackathon 2026, Stop Procrastinating track.

## Why

Getting an AC fixed means finding shops, calling several and asking each one the same questions, so people put it off. Jawab makes those calls.

## Status

Work in progress.

- [x] Understand a request in Hindi, English or Hinglish (Sarvam 105B)
- [ ] Find and rank nearby shops
- [ ] Call shops with Sarvam Voice Agents
- [ ] Compare answers on a live dashboard
- [ ] Speak a request (Saaras) and hear the result (Bulbul)

## Run it

Needs Node.js 22 or later.

```bash
npm install
cp .env.example .env.local   # then add your Sarvam API key
npm run dev
```

Try it:

```bash
curl -X POST http://localhost:3000/api/parse \
  -H "Content-Type: application/json" \
  -d '{"text": "Indiranagar mein kal AC repair chahiye, 800 se kam"}'
```

Run the tests with `npm test`.
