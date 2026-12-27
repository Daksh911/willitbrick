# How the risk score works

The score answers one question: **how much would you lose if the maker switched off its servers?**
It is not a rating of quality, privacy or security.

The code is in [`src/score.ts`](src/score.ts). Rules are checked in this order, and the first one that fits wins.

| Order | Risk | Rule |
|---|---|---|
| 1 | **Unknown** | "Works without internet?" or "What still works after a shutdown?" is unknown, **or** 3 or more of the 5 answers are unknown |
| 2 | **High** | Nothing works without internet, **or** nothing useful is left after a shutdown, **or** official support has already ended |
| 3 | **Medium** | Only some functions work offline or survive a shutdown, **or** support ends within 24 months, **or** the support date is unknown, **or** a paid plan is required, **or** it is unknown whether a paid plan is needed |
| 4 | **Low** | None of the above |

The 5 answers are: works offline, app or account, subscription, support end date, and what survives a shutdown.

## What the answers mean

- **Works without internet?** `yes` means the main job still works on your home network. `partly` means some of it does.
- **What still works after a shutdown?** `most`, `some` or `none`.
- **Support end date.** If dates differ by hardware version, the earliest is used. Dates are compared with today's date, so a score can get worse over time without a data update. A date often applies to one country, and the card shows which.

## Stated and inferred answers

Companies rarely say what would happen if they shut down.

- **Stated:** an official page says it.
- **Inferred:** worked out from what an official page says about using the device offline. The card marks these answers with * and "Inferred". Only "What still works after a shutdown?" may be inferred.

If there is no source for either, the answer is `unknown`. Answers are never guessed.

## Possible matches

If the exact model is not certain, the card says "Possible match" and shows no answers and no score.
