# WillItBrick

A Chrome extension that shows whether a smart device could become useless if its maker shuts down the servers.

![WillItBrick card on an Amazon product page](docs/screenshots/live-p110-open.png)

On supported product pages, a small card answers:

1. Does it work without internet?
2. Is an app or account required?
3. Is a subscription needed, and for what?
4. When does official support end?
5. What works after a shutdown?

It also gives an overall risk: Low, Medium, High or Unknown. Open any answer to see its source and the date it was last verified.

## Install

You need [Node.js](https://nodejs.org) 22.18 or newer, and Chrome 120 or newer.

1. Download this repository with **Code > Download ZIP** and unzip it, or clone it with git.
2. Open a terminal in the project folder and run:

   ```bash
   npm ci
   npm run build
   ```

3. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
4. Click **Load unpacked** and choose the `dist` folder.
5. Open a supported product, such as the [Tapo P110 on Amazon.in](https://www.amazon.in/dp/B0CH3N4D3X).

## Supported products

| Cameras | Plugs |
|---|---|
| TP-Link Tapo C200 | TP-Link Tapo P110 |
| TP-Link Tapo C210 | TP-Link Tapo P110M |
| Ring Indoor Cam (2nd Gen) | TP-Link Kasa HS103 |
| Blink Mini 2 | Belkin Wemo Mini (WSP080) |
| Google Nest Cam Indoor (wired, 3rd gen) | |
| Xiaomi Smart Camera C200 | |

On any other product, the extension shows nothing. To add one, see [CONTRIBUTING.md](CONTRIBUTING.md).

## How scoring works

- **High:** nothing useful is left without the company's servers, or support has already ended.
- **Medium:** only some functions survive, support ends within 24 months, or a key fact is missing.
- **Low:** the main functions work locally, with no paid plan required and more than 24 months of support left.
- **Unknown:** too much information is missing.

The full rules are in [SCORING.md](SCORING.md).

## Privacy

The extension runs only on product pages at Amazon.in, Amazon.com and Flipkart. It asks for no extra permissions, makes no network requests and stores nothing. All product data ships inside it.

## Limitations

- **Flipkart is not confirmed on live pages.** It passes tests on simplified pages, but the live site showed an error page to our test browser.
- **"What works after a shutdown?" is usually inferred** from official pages about offline use, because companies rarely say. These answers are marked with `*`.
- **Support dates can depend on country and hardware version.** The earliest date is used. No India-specific dates were found.
- **Multipacks and unclear listings show "Possible match"** without a score.
- **Data gets old.** Check the "last verified" date and open the source before you buy.
- The score is not a rating of quality, privacy or security.

## Development

```bash
npx playwright install chromium   # once, for the browser tests
npm run check                     # types, unit tests, build and browser tests
npm run verify-sources            # re-opens every source link (reads PDFs on macOS only)
```

## License

[MIT](LICENSE). This project is not affiliated with any shop or brand named here. Product names belong to their owners.
