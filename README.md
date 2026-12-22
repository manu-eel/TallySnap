# TallySnap
Turns a photo of a balance sheet or ledger into a formatted Excel workbook using Google Gemini.

## Run locally (Node 20+)
    npm install
    GEMINI_API_KEY=your_key ACCESS_CODE=your_code npm start

Open http://localhost:3000.

## Deploy on Render
New → Blueprint, pick this repository, then enter GEMINI_API_KEY and ACCESS_CODE.

Always compare the output with the original document. Never commit your API key.
