---
title: Locked Out After Too Many Tries
product_area: Sign-in
last_reviewed: 2026-12-20
owner: Iqrar Rizvi
applies_to: Tasklane 4.2
---

# Locked Out After Too Many Tries

## Symptom

The customer sees "Too many tries. Try again in 15 minutes." (code E-1002), even with the right password.

## Cause

After five wrong sign-in tries in a row, the account is locked for 15 minutes to keep it safe.

## Fix

1. Tell the customer to wait 15 minutes. Trying again during that time does not help.
2. After the wait, ask them to use the reset link from a **Forgot password** email, once, instead of typing the password again.
3. If they get a new error, look it up in the [error list](error-lookup.csv) or start with [Cannot Sign In With My Email And Password](kb-101-cannot-sign-in.md).

## If That Does Not Work

Pass the email address and the time of the last try to the support team. They can check if the lock has cleared.

## Related Articles

- [Cannot Sign In With My Email And Password](kb-101-cannot-sign-in.md)
- [Reset Email Did Not Arrive](kb-103-reset-email-missing.md)
