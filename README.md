# YGF Simulator

Fill a bowl from a 57-item malatang bar and hit the exact weight.

**Unofficial fan game.** Made by Rich Wu. Not made by, affiliated with or endorsed by YGF Malatang (Yang Guo Fu) or any other restaurant. Their name belongs to them.

- Plain HTML, CSS and JavaScript with three.js. Every ingredient is modelled in code (`food.js`). No build step.
- Scores live in Supabase (Postgres). The browser sends the moves, and the database replays the game and works out the score (`setup.sql`).
- Players are anonymous: a random ID and a generated nickname, which they can delete from the Scores screen.
- `net.js` holds the public (publishable) key. Never put a secret key in this folder.

Player numbers for the owner: in Supabase, open the SQL Editor and run `select * from malatang.report;`
