# Who should Jawab ring?

Approved by the user on 29 Dec 2026. Replaces the fixed tester phone.

**Why:** a judge who answers their own phone as the shop hears what Jawab does, which a practice run can't show. Real shops must stay behind a passcode only the owner has.

| Choice | Who is rung | Needs |
|---|---|---|
| Nobody (default) | Nobody. Answers are made up | Nothing |
| My phone | The number typed in, once, standing in for the first shop picked | `DEMO_PASSCODE`, an Indian mobile number, a ticked box saying it's their own |
| These shops, for real | The shops, 9 am to 7 pm | `LIVE_PASSCODE` |

- A choice is only offered when its passcode is set and `CALL_MODE` isn't `simulate`.
- The number is used while the request is being answered and is never saved. Only a keyed hash is kept for two days, to allow 3 calls a day to each number.
- **Known risk:** someone with the demo passcode could type in another person's number. The daily limits and the tick box reduce this. Give that passcode out privately.

**Approaches:** one choice with its own fields (chosen), or two passcode boxes side by side, where people could type into the wrong one.

**Build order:** server rules and tests, then the choice on the Pick step, then a walk with fake services, then publish.
