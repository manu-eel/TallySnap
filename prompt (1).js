module.exports = `Transcribe the table(s) in this image of a financial document (balance sheet, ledger, etc).
Return only JSON:
{"sheets":[{"title":"","subtitle":"","columns":[{"group":"","name":"","type":"text|number"}],
"rows":[{"cells":[],"sumRows":[],"unsure":[]}]}]}
Rules:
- Copy exactly what is printed. Never calculate, correct or invent a value.
- cells has one entry per column, in order. Number columns hold plain numbers (no commas or currency) or null. Parentheses mean negative. Text columns hold strings.
- group is a heading spanning several columns (e.g. "Debit side"), otherwise "".
- Keep section headings as their own rows.
- For a total or subtotal row, sumRows lists the 0-based indices of the rows it adds up (no double counting); otherwise [].
- unsure lists column indices that are hard to read.
- Two-sided statements: keep both sides next to each other as printed.`;
