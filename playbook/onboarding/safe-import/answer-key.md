---
owner: Iqrar Rizvi
last_reviewed: 2026-12-28
applies_to: Tasklane 4.2
---

# Answer Key: Built-in Mistakes

Try the [practice files](practice-files/) first, following the steps in [your first safe import](first-safe-import.md). Row numbers are line numbers in the file, with the header as line 1. There are 7 built-in mistakes in 3 files, and the import-checks tool prints 4 problems for the first two files and refuses the third file until its header is fixed.

## receipts-week-1.csv

| File | Row | What is wrong | How to fix |
| --- | --- | --- | --- |
| receipts-week-1.csv | 4 | The receipt id R-1002 is a duplicate of row 3 | Give the box its own id, R-1003, once you have checked the paperwork. Never delete a row to hide a duplicate without asking |
| receipts-week-1.csv | 6 | The quantity is -6, and a quantity must be 1 or more | Find the real count in the delivery note and write it as a whole number (6) |

## receipts-week-2.csv

| File | Row | What is wrong | How to fix |
| --- | --- | --- | --- |
| receipts-week-2.csv | 3 | The date 03/09/2026 is not written year-month-day | Write it as 2026-03-09 |
| receipts-week-2.csv | 5 | The row has 6 values but the file has 5 columns, because of an extra comma at the end | Take the extra comma off the end of the line |

## receipts-week-3.csv

| File | Row | What is wrong | How to fix |
| --- | --- | --- | --- |
| receipts-week-3.csv | 1 | The header has no shelf column, so the tool refuses the whole file | Add the column `shelf` to the header and a shelf code to every line (A2, C1 and B1 are the shelves on the delivery note) |
| receipts-week-3.csv | 5 | An empty line made of commas at the bottom of the file | Delete the empty line |
| receipts-week-3.csv | 6 | A second empty line made of commas at the bottom of the file | Delete the empty line |

Once the header of the third file is fixed, the tool lists every column of rows 5 and 6 as required but empty (10 problems). That is how you know the empty lines are there.

## Checking Yourself

After the fixes, each file should say 0 problems and match its file in [clean/](clean/).
