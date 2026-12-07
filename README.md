# Illuminated Life

Be holy, for I am holy. A Catholic rule of life in eight fields, 0 to 7: a website, the book *Illuminated: The Image of God, Embodied* (PDF), and its companion app, a digital chapel.

Live: https://app.lartedellamore.com/ (the app itself is at /app.html)

> One Master entrusts one steward with eight fields in three rings:
> Eight fields, 0 to 7: 0 Soul and Holiness at the centre; the Person (1 Body and Mind, 2 Heart and Relationships); the Household (3 Home and Stewardship, 4 Work); the World (5 Creation, 6 Mission, 7 Vocation).
> In every field the same four movements take place: **receive, bless, spend, return.**

## What it does

| Screen | What you do there |
| --- | --- |
| **Today** | See the rose window (seven petals around a gold centre, one per field), your field for the season, and today's practices. Floor mode reduces the day to three lines for hard weeks. |
| **Fields** | Open any of the eight fields: what it is for, its disorder, questions to examine, the four movements, and a ladder of four rungs. |
| **Rule** | Your floor, your daily, weekly, monthly and yearly practices, your parish and your three people, and the precepts of the Church. Export to your calendar or print as a booklet. |
| **Diary** | Seven things you are grateful for, three you are praying for, one act of service, and where you saw light. Save it as a PDF. The evening Examen lives here too. |
| **More** | The Steward's Model, the season review, the Church's year (the whole General Roman Calendar), the Treasury, prayers, and backup. |
| **The Treasury** (More) | The month at a glance (received, returned, spent, in hand), the six parts against their shares, a year strip and a monthly money examen. A ledger you fill by hand or from your bank's CSV file (ING, Rabobank, ABN AMRO, bunq, Revolut, PocketSmith and others), read on the device; it learns where lines belong. Goals and debts with progress. The theology of money: twelve short chapters with Douay-Rheims Scripture and Catechism paragraphs. |
| **The accountability buddy** (More) | One person, an agreed rhythm, the fields you hold each other to, questions to bring, private notes of each call, a reminder on Today when a call is due, and the calls in your calendar file. Nothing is written for you to send. |
| **Claude fills it in** (only inside the Claude artifact) | In the Ledger: write in your own words, or add photographs of receipts or a statement, and Claude writes the lines in the six parts for you to check. "Let Claude place them" sorts lines without a place, sending only their descriptions and amounts. On this website there is no AI; nothing is sent anywhere. |
| **Desk** | The steward's desk: today's three, evening pages, the closet of everything a life is given to steward, a Rule of Life drawn from it, the virtues, the faith in summary, the body, the plan and goals, and a PDF of the Rule. It starts empty. It has its own backup under Assistant. |
| **Scan** | Photographs of bills, letters and receipts are straightened and made into one PDF, named by date and album, and offered as a download. The pictures stay on the device. |
| **Rosary · Virtues · Vatican** (More) | The chapel book: the Holy Rosary with a bead counter and today's mysteries, the virtues and their vices with a test, and links to the documents of the Holy See. |
| **The Rule board** (More) | Life rules, personal penance, and mistakes turned into lessons. |
| **The Body studio** (More) | Training (barre, calisthenics, strength, cardio) with line-figure animations, and nourishment by how the body feels. It counts no calories. |
| **The timeline of graces** (More) | Highlights from every field, 0 to 7, on one line, coloured by field. Stickers and completed goals and debts appear on it by themselves. |

## Design promises

1. It lights and never scores. No points, no streaks.
2. A lit petal records a practice kept. It does not measure grace.
3. It asks about one field at a time.
4. You can always begin again without penalty.
5. It sends you out of itself: to your parish, your confessor, your friends and the poor.
6. Everything stays on your own device. Nothing is sent anywhere. There are no accounts, no analytics and no trackers.

## How it is built

Plain HTML, CSS and JavaScript. No framework and no build step. The one library is jsPDF, kept in `js/` and loaded only when the Desk or Scan makes a PDF. Open `index.html` (the website) or `app.html` (the app) in a browser and it runs.

```
index.html              the website (landing page for the book and the app)
404.html                the page shown for a wrong address
css/site.css            the website's styles
robots.txt, sitemap.xml for search engines
app.html                the app's page shell
css/styles.css          the app's design system (colours, type, components; light and dark)
book/illuminated.pdf    the book (62 pages)
assets/                 cover, screenshots and the share image (og.jpg) used by the website
assets/fonts/           Cormorant Garamond and Inter, hosted here (no Google Fonts)
js/data.js              every word the app says: fields, laws, prayers, verses
js/liturgy.js           the Church's year: the General Roman Calendar, day by day
js/calendar-data.js     the celebrations of the calendar (and the Netherlands)
js/money.js             the theology of money, the bank-file reader, the buddy and timeline words
js/app.js               state, screens and events
js/desk-data.js         the words of the Desk: themes, virtues, doctrine, prayers
js/desk.js              the Desk (drawn in its own shadow root, inside the Desk tab)
js/scan.js              Scan (photographs to PDF, inside the Scan tab)
js/rosary-virtues.js    the chapel book, opened from More
js/rule-board.js        the Rule board, opened from More
js/body-studio.js       the Body studio, opened from More
js/body-moves.js        the line-figure animations of the Body studio
js/jspdf.umd.min.js     jsPDF (MIT licence), loaded only when a PDF is made
sw.js                   offline cache (works once the site is on https)
manifest.webmanifest    lets a phone install it to the home screen
icons/                  the rose window icon (icon.svg, and PNGs at 32, 180, 192 and 512 pixels)
docs/BRIDGE.md          how each chapter of the book becomes a screen
```

To change the wording, edit `js/data.js`. You do not need to touch the logic.

## Put it online with GitHub Pages

1. Create a new repository on GitHub (for example `illuminated-life`).
2. Upload everything in this folder, or push it:
   ```
   git remote add origin https://github.com/YOUR-NAME/illuminated-life.git
   git push -u origin main
   ```
3. In the repository, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
4. After a minute the app is live at `https://YOUR-NAME.github.io/illuminated-life/`.
5. On a phone, open that address and choose **Add to Home Screen**.

When you publish changes later, raise the `VERSION` in `sw.js` so installed phones pick up the update.

## Companions

The app links out to the prayer apps people already use: Laudate, Divine Office, Ascension and Hallow. These are independent works. Illuminated Life is not affiliated with them.

## Where your data lives

In the browser's local storage, on the device you use. Clearing browser data erases it, so use **More → Keep my words safe** to save a backup file. A backup can be restored on another device.

## Theology and authority

The app follows Sacred Scripture and the Catechism of the Catholic Church, and Catechism paragraph numbers are shown so each claim can be checked. It is a private work of formation, not an official text of the Church. It carries no imprimatur. The text awaits review by a priest, and it is submitted to the Church's judgement. The liturgical calendar is a simplified general Roman calendar; local calendars differ.

The app is not a spiritual director, a confessor or a diagnosis.

## Rights

© Wietske Hoencamp. All rights reserved unless a licence is added here.

## Colours

Each field has its own colour, the same as its folder in Finder, its Notes folder and its calendar: gold for 0 Soul and Holiness, then green, red, blue, purple, orange, grey and yellow for 1 to 7. These are a memory aid and are not liturgical colours. The calendar uses the liturgical colours of the day, shown as small dots.

## The Guide, the Icon Screen and My day

- **The Guide** (`js/guide.js`) asks fixed questions and drafts a first Rule and a day plan. On this site it is not an AI. Inside a Claude artifact the same app can also draft with Claude, if the viewer allows it.
- **The Icon Screen** (`js/icons.js`) is the five-panel iconography from *Accedite et Illuminamini*. Its items were written for this app and await a priest's review.
- **Calendar**: the app exports `.ics` files. It cannot read or write a calendar account.
- The picture of the model is a parish church: lamp, temple, house, field.

## Guides and sources

- `book/illuminated.pdf`: the book, typeset.
- `book/illuminated.md`: the book's text as Markdown.
- `guides/a-home-for-everything.pdf`: the setup plan for the fields on a laptop and phone.

## Diary photographs

Each diary day can hold up to ten photographs (`js/photos.js`). They are made smaller, their location data is removed, and they are stored only in the browser's IndexedDB on that device. Nothing is uploaded.
