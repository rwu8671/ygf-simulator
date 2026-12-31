# YGF Simulator

Fill three malatang bowls blind, hit the exact weight, and beat the clock.

**Unofficial fan game.** Made by Rich Wu. Not made by, affiliated with or endorsed by YGF Malatang (Yang Guo Fu) or any other restaurant. Their name belongs to them.

- Plain HTML, CSS and JavaScript with three.js. Every ingredient is modelled in code (`food.js`). No build step.
- Food is solid: `phys.js` cuts a collision shape from each model and [Rapier](https://rapier.rs) (`rapier.js`, Apache 2.0) works out how the pieces land.
- `look.js` gives the food its texture, gloss, translucency and contact shadows.
- `soft.js` draws the bowl on the processor when a browser has graphics acceleration turned off, so the 3D always shows.
- Scoring, in `rules.js`: closeness (up to 1,000) x time left (up to x2) x 1.5 if only the bonus trays are used, with at least 3 kinds.
- Usernames and scores live in Supabase (Postgres). The browser sends the pieces taken, and the database replays each bowl and works out the score (`setup.sql`, then `upgrade.sql`).
- `net.js` holds the public (publishable) key. Never put a secret key in this folder.

For the owner, in the Supabase SQL Editor:

- Player numbers: `select * from malatang.daily_report;`
- Hide someone from the leaderboard: `update malatang.players set hidden = true where username = 'name';`
- Block a word in usernames: `insert into malatang.blocked values ('word');`
