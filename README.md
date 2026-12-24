# Kaon Ta

A small web app that decides what to eat. Spin the table of dishes (tap or flick it), get one pick, or answer up to three quick questions.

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
- `meals`: `breakfast`, `lunch`, `dinner`, `treat` or `drink`. Use one or more.
- Drinks use `hot` and `boost` (true or false) in place of `spicy`, `saucy` and `filling`.
- `goesWith` and `note`: optional short lines shown with the result.
- `art`: optional drawing. Without it, the name is used to guess one. Pick from `parotta`, `biryani`, `dosa`, `chickengravy`, `mutton`, `beef`, `fish65`, `bulgogi`, `thaicurry`, `friedrice`, `garlicrice`, `pizza`, `friedchicken`, `sandwich`, `english`, `continental`, `shawarma`, `waffles`, `icecream`, `sushi`, `nasigoreng`, `miegoreng`, `padthai`, `ramen`, `pasta`, `momos`, `chickenrice`, `teriyaki`, `springrolls`, `toast`, `bacon`, `eggs`, `oats`, `pancakes`, `burger`, `falafel`, `hummus`, `cheesecake`, `brownie`, `donuts`, `coffee`, `decaf`, `milo`, `hotchocolate`, `milktea`, `icedtea`, `icedcoffee`, `coke`, `tang`, `lemonade`, `mangoshake`, `covered`.
- `color`: optional background for the result, as a six-digit hex like `"#ffd23f"`. Text turns light on dark colours.

Meals are at the top of the file. A meal can have an `ask` (the headline) and a `color` too; keep it light, because the text on it is dark.
`from` is the starting hour on a 24-hour clock.
`newDayAt` is the hour when "Not today" dishes come back.

## Try it on your computer

```
python3 -m http.server
```

Then open http://localhost:8000.

## Privacy

`menu.json` is public if the repo or site is public.
Recent picks and "Not today" choices stay in the browser on each phone.

## What is in here

- `app.js`: choosing, the wheel, the questions and the result.
- `art.js`: the dish drawings, written as SVG. Add one to `DISHES` to make a new `art` name.
- `style.css`: colours are at the top.

The Anek Latin font is under the SIL Open Font License (`fonts/LICENSE.txt`).
