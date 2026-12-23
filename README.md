# TallySnap

**Catch the mistake before it costs you.** TallySnap turns a photo of a balance sheet or ledger into a formatted Excel workbook, with a review step before you download.

Live demo: https://tallysnap.onrender.com/

![TallySnap](screenshot4.png)
## Features
- Reads PNG, JPG and WebP images with Google Gemini
- Optional instructions for the columns you want
- Flags totals that don’t add up and cells that are hard to read
- Editable tables, so you can correct figures before export
- Excel output with headings, frozen header rows, number formats and SUM formulas for matching totals
- Large photos (up to 40 MB) are resized in the browser
- Sample ledger with a deliberate mistake to try

## Tech
Node.js, Express, ExcelJS, plain HTML/CSS/JavaScript and the Gemini API. Developed with AI assistance.

## Run locally (Node 20+)
    npm install
    GEMINI_API_KEY=your_key npm start

Open http://localhost:3000.

## Settings
| Variable | Purpose | Default |
|---|---|---|
| `GEMINI_API_KEY` | Required | none |
| `GEMINI_MODEL` | Model ID | `gemini-3.5-flash-lite` |
| `DAILY_LIMIT` | Images per day, reset on server restart | 50 |

## Deploy on Render
Create a Web Service from this repository with build command `npm install`, start command `npm start`, and `GEMINI_API_KEY` as an environment variable.

## Limitations and privacy
- Readings can be wrong. Compare every figure with the original; total checks don’t catch every error.
- One image at a time; PDFs are not supported.
- The demo is public. Upload made-up records only. On Gemini’s free tier, Google may use uploads to improve its products and people may review them.

Never commit your API key.
