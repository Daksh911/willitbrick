# Contributing

The most useful contribution is a well-sourced product. If you don't write code, open an ["Add a product" issue](../../issues/new?template=add-a-product.yml) instead.

## Data rules

1. **Open and read a source for every answer.** Prefer the maker's own pages.
2. **Never guess.** If there is no source, use `"value": "unknown"` with `"basis": "none"`, and link the page you checked.
3. **Use the exact model number.** P110 and P110M are different products.
4. **Write summaries in your own words.** Don't copy text from the source.
5. **Only `afterShutdown` may be `"inferred"`,** and only from an official page about offline use. Every other answer must be `"stated"` or unknown.
6. **Name the country in `scope`** if a source covers only one. If dates differ by hardware version, use the earliest and explain it in the summary.

## Add a product

1. Copy a file in `data/products/` and name it after the new `id`.
2. Fill in `match`, using lower case and spaces instead of punctuation:
   - `exact`: phrases that prove the model. Every phrase in one inner list must be present.
   - `possible`: phrases that only suggest it, such as a multipack number.
   - `exclude`: phrases that prove it is something else.
   - `doubt`: phrases that turn an exact match into a possible one.
3. Fill in the answers. In `mustContain`, put a few words from the source that support the answer. They are used to re-check the page and are not shown to users.
4. Add listing titles to `tests/match.test.ts`, including one similar product that must not match.
5. Update the product count in `tests/schema.test.ts`, the scores in `tests/score.test.ts` and the table in `README.md`.
6. Run `npm run check` and `npm run verify-sources`.

If a site blocks automated reading, don't work around it. Check the page by hand and say so in the pull request.

## Code changes

Keep dependencies few. The extension must not make network requests, store data or ask for new permissions. If you change a scoring rule, update `SCORING.md` in the same pull request.
