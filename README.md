# Main Quests

A small habit tracker that installs on an Android phone from the browser. It has no server and no account, and it sends nothing anywhere: ticks, notes and readings stay in the browser's storage on the phone.

- `index.html`, `app.js`, `style.css`: the screens. `core.js`: the rules for dates, stages and traffic lights. `art.js`: the picture and icon. `sw.js`: keeps the app working with no signal.
- The habits, targets and dates aren't in this code. They come from a plan file that is loaded once on the phone.
- After changing any file, raise the version at the top of `sw.js` so that phones pick up the change.
