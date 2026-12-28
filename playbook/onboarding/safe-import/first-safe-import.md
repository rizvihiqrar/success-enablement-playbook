---
owner: Iqrar Rizvi
last_reviewed: 2026-12-28
applies_to: Tasklane 4.2
---

# Your First Safe Import

Use this when it is your first time loading a file of many rows into a system, such as a list of stock, tasks or customers. A bulk import is fast, and one bad row can load half a batch or charge the wrong order. Seven small steps keep it safe. You do all of them, every time, in this order.

The practice company is **Harbourlight Supplies**, an invented shop that gets boxes of stock each week. Its file is called a stock receipts upload: one line for each box that arrived. Every name and number here is made up.

## What You Need

- The three [practice files](practice-files/) with seeded mistakes (seeded means we put the mistakes in on purpose, so you can find them).
- The [column list](column-list.md), which says what each column may hold.
- The [answer key](answer-key.md), to check yourself after you try. Do not open it first.
- The [quiz](quiz.md), when you have finished.
- To run the optional file checker in step 2: Node 24 or newer, and the platform repository's import-checks package. Without it, check the file by eye against the column list.

## 1. Back Up

Before you change anything, save a copy of what is there now.

- Export the current list from the system and keep the file. Name it with today's date, such as `stock-before-2026-03-02.csv`.
- Keep the file you are about to load, untouched. Work on a copy if you need to fix it.
- Write down who you will call if it goes wrong (your lead, or the owner of the system).

No backup, no import. It is the only step that cannot be done afterwards.

## 2. Check The File Against The Column List

The column list is the rule book. Open the file and compare it with the list, one column at a time.

- Are all the columns there, with the same names, in the same order?
- Does every line have the same number of commas?
- Is every required column filled in?
- Is each date written the way the list says (year-month-day)?
- Is each number the kind the list says (a quantity is a whole number, 1 or more)?
- Is each id different from every other id?
- Are there empty lines or lines of only commas at the bottom?

If you have the platform repo, the import-checks tool does this for you and writes nothing. From the folder `packages/import-checks`, run:

```
node src/cli.ts <path to the file> --spec <path to this folder>/stock-receipts.spec.yaml --scan-only
```

It prints a table of Row, Data and Problem. A row number is the line number in the file, and the header is line 1. If it prints 0 problems, go on. If not, fix the file and run it again until it says 0.

## 3. Dry Run On A Few Rows

A dry run is a small practice load. Take 3 good rows from the file, and load only those.

- Use the test area if the system has one.
- If it does not, load the 3 rows for real, then take those 3 rows out of a copy of the file (keep the original untouched, as in step 1) so they are not loaded twice. Count the system again after this dry run, and use that number as your before count in step 4.
- Open the loaded rows and check them by eye: each value is in the right column, and the date and quantity look right.

If anything looks wrong, stop and find out why. Do not carry on.

## 4. Count Before

Write three numbers on paper or in a note, before the real run:

| Count | Example |
| --- | --- |
| Rows already in the system | 40 |
| Rows in the file (not counting the header) | 6 |
| Rows you expect after the real run | 46 |

The last number is the first plus the second. If the file has a total quantity, write that down too.

## 5. Real Run

Load the whole file. Do not touch anything else while it loads. If the system shows a message, read it all and write it down.

## 6. Count After

Count again and compare with the number you wrote in step 4.

- The rows in the system should be exactly what you expected.
- Open 3 rows by eye: the first, the last and one from the middle.
- Check the total quantity if you wrote one down.

If every count matches, tell the person who asked for the import, and keep the backup for at least a week.

## 7. When It Goes Wrong

Stay calm. A backup means nothing here is lost.

1. Stop. Do not run the file again to "fix" it. A second run usually makes duplicates.
2. Write down what you saw: the message, the counts, the time.
3. Do not delete rows by hand.
4. Call the person you wrote down in step 1, and give them the backup file and your notes.
5. Once it is put right, fix the cause in the file, and start again from step 1.

## Practice Run

1. Run the three practice files through steps 2 and 4. Write down each mistake: the file, the row and what is wrong.
2. Check yourself against the [answer key](answer-key.md).
3. Answer the [quiz](quiz.md).
4. Fix one practice file in a copy, check that it says 0 problems, then compare with the matching file in [clean/](clean/).
