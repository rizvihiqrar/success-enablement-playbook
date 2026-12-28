---
owner: Iqrar Rizvi
last_reviewed: 2026-12-28
applies_to: Tasklane 4.2
---

# Column List: Stock Receipts Upload

The rule book for the practice files in the [first safe import lesson](first-safe-import.md). The file is comma-delimited, with a header line, and the columns come in this order. The same rules are written for the checker in [stock-receipts.spec.yaml](stock-receipts.spec.yaml), and the shelf codes are in [shelves.csv](shelves.csv).

| Column | What goes in it | Rules |
| --- | --- | --- |
| receipt id | A short code for the box, such as R-1001 | Required. At most 8 characters. Different on every line |
| item | What came in, such as tea-tin | Required. At most 12 characters |
| received | The day the box arrived | Required. A real date, written year-month-day, such as 2026-03-02 |
| quantity | How many are in the box | Required. A whole number, 1 or more |
| shelf | Where the box went | Required. One of the codes in the shelf list: A1, A2, B1, C1 |

A sample line: `R-1001,tea-tin,2026-03-02,12,A1`
