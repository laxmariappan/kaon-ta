# Kaon Ta

A small web app that decides what to eat. Spin the wheel, get one pick, or answer three questions.

No login, no tracking, no build step.

## Put it online

1. Create a GitHub repo and push these files to the `main` branch.
2. Open **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.
3. Open the link GitHub shows you.

On iPhone, open the link in Safari, then **Share > Add to Home Screen**.

## Change the menu

Everything is in `menu.json`. Add a dish like this:

```json
{ "name": "Ramen", "cuisine": "Asian", "meals": ["lunch", "dinner"], "spicy": false, "saucy": true, "filling": true }
```

- `cuisine`: any word. New ones become a button on their own.
- `meals`: `breakfast`, `lunch`, `dinner` or `treat`. Use one or more.
- `goesWith` and `note`: optional short lines shown with the result.

Meal times are at the top of the file. `from` is the starting hour on a 24-hour clock.
`newDayAt` is the hour when "Not today" dishes come back.

## Try it on your computer

```
python3 -m http.server
```

Then open http://localhost:8000.

## Privacy

`menu.json` is public if the repo or site is public.
Recent picks and "Not today" choices stay in the browser on each phone.

The Baloo 2 font is under the SIL Open Font License (`fonts/LICENSE.txt`).
