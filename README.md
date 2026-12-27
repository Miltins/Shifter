# Shifter

A work hour and salary tracker that runs in the browser. Pick when a shift started and ended, and Shifter calculates the hours and the pay.

It replaces a notes app where shifts, hours and pay were typed in and added up by hand.

## Features

- Log one shift per day in 30 minute steps, including shifts that cross midnight or last more than 24 hours
- Automatic salary with tiers, night hour bonuses and a bonus for nights spent abroad
- Edit the calculated hours or salary when real life differs from the rules
- Swipeable calendar that shows which days were worked
- Totals for a week, month, year or custom period
- Saves automatically in the browser, with an optional backup file
- Light and dark mode

## Run it

Download the project and open `index.html` in a browser. There is nothing needed to install.

To see it with data, click **Load a copy** and choose `sample-data.json` (made-up shifts from November and December 2026).

Shifts are saved in the browser's local storage and never leave the computer.

## Pay rules

| Shift length | Base pay |
|---|---|
| Up to 8 h | 50 € |
| 8 to 12 h | 75 € |
| 12 to 16 h | 100 € |
| 16 h + | 125 € |

- A shift of exactly 8, 12 or 16 hours gets the lower amount, with the option to choose the higher one.
- Every night (0:00 to 6:00) adds 25 €.
- Every night spent outside Latvia adds 25 €.
- A shift belongs to the day it starts.

## How the code is organised

Plain HTML, CSS and JavaScript, with no frameworks or build step.

| File | What it does |
|---|---|
| `index.html` | Page structure |
| `style.css` | Colours and layout |
| `js/dates.js` | Date and number helpers |
| `js/rules.js` | Pay rates and salary calculation |
| `js/storage.js` | Checking, loading and saving shifts |
| `js/ui.js` | Small helpers for messages and dialogs |
| `js/form.js` | The form for adding and editing a day |
| `js/summary.js` | Totals and the list of shifts |
| `js/calendar.js` | The swipeable calendar |
| `js/backup.js` | Backup and restore |
| `js/main.js` | Connects buttons to functions and starts the app |

## Tests

The pay rules have automated tests. With [Node.js](https://nodejs.org) 20 or newer installed, run:

```bash
node --test
```

## About

Designed around real shifts and pay rules, and built with the help of Claude.