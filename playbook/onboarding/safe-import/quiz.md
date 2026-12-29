---
owner: Iqrar Rizvi
last_reviewed: 2026-12-28
applies_to: Tasklane 4.2
---

# Quiz: Your First Safe Import

Ten questions about the [first safe import lesson](first-safe-import.md). Cover the answers and try each question first.

1. What is the very first step, and why does it come first?
2. What does "built in" mean in the practice files?
3. The header has 4 columns and the column list has 5. What do you do?
4. A date is written 03/09/2026 and the list says year-month-day. How should it be written?
5. Two lines have the same receipt id. May you delete one of them to make the problem go away?
6. A quantity is -6. Why is that a problem, and where do you find the real number?
7. What is a dry run, and how many rows does it load?
8. The system has 40 rows and the file has 6. How many should it have after the real run?
9. The counts after the real run do not match. What is the first thing you do?
10. Why must you not run the same file again to fix it?

## Answers

1. Back up. It is the only step that cannot be done afterwards, so a mistake can be undone.
2. We put the mistakes in on purpose, so you can practise finding them.
3. Stop. Do not load the file. Add the missing column to the header and a value to every line, using the delivery note or the person who sent the file.
4. 2026-03-09.
5. No. Find out why the id repeats, and give the box its own id, or ask the person who sent the file. Deleting hides the problem.
6. A quantity must be a whole number, 1 or more, so a negative one is a typing mistake. Find the real count in the delivery note.
7. A small practice load of 3 good rows, in the test area if there is one, checked by eye before the real run.
8. 46, because 40 plus 6.
9. Stop, write down what you see (the message, the counts and the time), and call the person you wrote down in step 1.
10. A second run usually loads the same rows again and makes duplicates.
