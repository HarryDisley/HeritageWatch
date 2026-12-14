# Contributing to Standing

Thank you for helping. Standing is a small, careful project, so the most useful contributions are corrections and better sources.

## Report a mistake or suggest a source

Open an issue and include:

1. The page (a link) and the exact sentence or status you think is wrong.
2. What you believe is correct.
3. A source for it. Official records (UNESCO, government and treaty registers, courts) are best, then academic and institutional sources, then reputable journalism.

Corrections are checked against the source and approved by the maintainer before they go live. Corrections to published records are logged, not silently overwritten.

## The rules content must follow

- **No fabrication.** Never add a fact, quote, date, statistic or source you have not read yourself.
- **Four descriptive statuses only** (Safe, Moderate Concern, High Concern, Critical Concern) for heritage sites. No numerical risk scores, rankings or predictions.
- **Countries and cases have no statuses.** They record documented facts, with a link to the official register or decision.
- **Facts and interpretation stay separate**, and uncertainty is stated plainly.
- **Every change to content is approved by the maintainer.** AI tools may help draft or summarise, but cannot publish or decide a classification.

The full rules are on the [Methodology page](https://www.standingatlas.org/methodology).

## Code changes

1. Fork the repository and create a branch.
2. `npm install`, then `npm run dev` (see the README for the database setup).
3. Run `npx tsc --noEmit` and `npm run lint` before opening a pull request.
4. Keep changes small and explain why, not just what. Please open an issue first for anything that changes the database schema, the visual identity or the methodology.
5. Never commit secrets. The `.env` file stays on your machine.

## Conduct

Be kind and be accurate. Heritage and conflict are sensitive subjects: keep discussion factual and sourced.
