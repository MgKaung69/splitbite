# SplitBite

SplitBite is a web app I'm building to split restaurant bills by who had each dish. If you skipped the shrimp and beer, you shouldn't have to pay for them.

**Status** — Planning. The first milestone is a tested bill calculator. There’s no app to run yet.

## A ฿690 hotpot dinner

Kai pays for dinner. Everyone shares the hotpot, only Win and Kai eat the shrimp, and Kai orders a beer.

| Item | Bill | May | Win | Kai |
| --- | ---: | ---: | ---: | ---: |
| Hotpot set | ฿360 | ฿120 | ฿120 | ฿120 |
| Shrimp | ฿240 | — | ฿120 | ฿120 |
| Beer | ฿90 | — | — | ฿90 |
| **Total** | **฿690** | **฿120** | **฿240** | **฿330** |

An equal split would cost each person ฿230. May would pay ฿110 extra for food and drinks she didn't have.

**Expected transfers** — May sends Kai ฿120 and Win sends Kai ฿240. Kai gets ฿360 back, leaving ฿330 as his share.

## First version

- [ ] Split each item equally among the people who had it.
- [ ] Enter diners, the payer and receipt items on a phone.
- [ ] Let people skip categories like seafood or alcohol and adjust individual dishes.
- [ ] Show each person's breakdown and copy a summary for PromptPay or bank transfers.

The app will calculate what to send. Friends will make the transfers themselves.

## How I'll test the calculator

- **Shared dishes** — Reproduce the hotpot example above, including both transfers.
- **Rounding** — Work in whole satang. For ฿100 shared three ways, assign the extra satang to the first diner in the list so the shares are ฿33.34, ฿33.33 and ฿33.33.
- **Missing diners** — If nobody is selected for a dish, flag that item before showing a final split.
- **Totals** — Check that all shares add up to the receipt total and the payer never appears as a sender.

## Later

Once manual entry works, I'll add service charges, VAT and discounts, then try receipt photo uploads with a chance to correct the detected items before splitting.
