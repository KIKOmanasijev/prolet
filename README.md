# Prolet

A small multiplayer town: walk around central Kočani, sit at a table in Prolet, talk by voice or text.

- `shared/`: the map (real OpenStreetMap geometry, 1 tile = 1 metre), looks and message types
- `server/`: the WebSocket town server, one process for everybody; it keeps a few totals and nothing about anybody
- `src/three/`: the 3D view (three.js) from behind your own back or through your own eyes; `src/render.ts` is the map view. V or „Поглед“ in the phone goes through the three
- `src/`: movement, waiter and bartender, voice (browser to browser WebRTC), interface
- `art/`: Blender scripts that render every picture in `src/art/` for the map view (ground, furniture, people, drinks), all with the same camera and sun,
  and make the people of the 3D view in `src/art3d/`

```
npm install
npm run dev        # game on :5173, server on :3101
npm test
npm run snapshot   # draws the town to snapshots/*.png
```

Every push to `main` goes live by itself: our own server builds it (see below) and open pages reload when it suits the player.

### Who works on what

`node scripts/claim.mjs` shows it, `start "<topic>" <files>` claims a topic and the next version number, `done <id>` gives it back; Claude does this
by itself (`CLAUDE.md`, and a hook in `.claude/settings.json` shows the claims when a session starts). The claims are public: `LOCK.md` on the branch
`claims`, which is never deployed; do not merge or delete it. After 6 hours without `renew` a claim counts as abandoned, after 3 days it is dropped.

### Movement and graphics

`src/gait.ts` is how people walk and run: stride, cadence, joint angles and foot contact from measurements of real people, at any speed.
`tests/gait.test.ts` fails when feet slide, joints snap or bend too far, or a cycle does not close.
The 3D view draws at most 60 pictures a second, 30 when nothing nearby moves. `src/three/tune.ts` makes three.js skip light that reaches nothing;
never use materials with `transmission`, they draw the whole town twice.

### Own server

`deploy/` runs the same town on one Ubuntu server: Caddy in front, one Node process (`deploy/town.ts`), no database.
Copy the folder there and run `setup.sh` as root; running it again is safe. After every push to `main` GitHub calls
`/deploy`, and `update.sh` builds the commit, starts it once as a trial and only then puts it online. A commit that does not
build leaves the old version running. Changes in `deploy/` itself, apart from `town.ts`, need `setup.sh` again.
In a big crowd everyone hears the nearest voices only, and the 3D view draws the nearest people in full and the rest simply.
`npx tsx scripts/crowd.ts` fills a town with walking people to measure it.

3D view: walk with WASD, drag to look around, scroll to zoom, Space jumps (in a car it is the handbrake). A phone is held on its side:
one thumb walks, the other looks around and has the jump button; pull the stick far up to keep running. The microphone menu swaps the thumbs.
Phones have no keys: what E does shows there as a button (`usable()` in `src/main.ts`), and no text may name a key when `touch` is true. `scripts/mobile-e2e.ts` plays every place on four phone sizes and checks it.
Cars: the models and how often each stands in town are in `shared/cars.ts`, their measures, lamps and grilles in `src/three/models.ts`, the badges in `src/three/badges.ts`.
`npx tsx art/peugeot.ts look golf a4` draws them to look at; after a change `npx tsx art/peugeot.ts` and `npm run pack` make the pictures of the map view.
Money, levels and work: prices, wages and rules are in `shared/jobs.ts`, the jobs in `server/jobs.ts`, what everybody owns in `server/purse.ts`
(`purses.json` next to the statistics, by the hash of a secret in the browser's storage). The server decides everything; browsers only show it (`src/work.ts`).
`scripts/jobs-e2e.ts` plays all jobs in Chrome.
Things that move or can be used get a model in `src/three/` and a place in `View3D.draw()`. A new `PropKind` needs one in both views.
A name like Bojana starts with a girl (`shared/names.ts`; there Martin Dimitrov is always a pig, on four legs, which he finds out in town), until the player picks a body.
Hair for every body, skirts and dresses are fitted in `src/three/wear.ts`; the map view paints them in `girlCell()` of `src/tint.ts`.
The people come from `art/humans.py` (Blender with the MPFB add-on; set `BLENDER_USER_RESOURCES` if it lives elsewhere),
surfaces and furniture from `art/surfaces.sh`.

The browser gets small copies of the art from `src/packed/`: after any change in `src/art/` or `src/art3d/` run `npm run pack` (a minute) and commit what it writes; a test reminds you.
`npx tsx scripts/bench.ts load` and `run` measure loading and drawing, `scripts/weak-e2e.ts` tries browsers where something is missing.

To change the art, run the scripts with Blender (`blender -b -P art/people.py`, `art/dog.py`, `art/things.py`, `art/town.py`). The pig needs no Blender: `npx tsx art/pig.ts` makes its map pictures from `src/three/pig-shape.ts`.
After a map change run `npx tsx art/export.ts` before `art/town.py`. That also needs a higher `MAP` in
`shared/protocol.ts`: pages that still have the old map are then told to reload, and the two never share a town.
`shared/world.ts` holds Prolet itself (window room, bar, dark room, smoking area, tables) and its own block; `shared/town.ts` the streets,
houses and names on walls around it. `.art/` holds temporary render output.

Voice goes through the WebSocket server at first and moves to a direct browser to browser link when
the network allows one. `scripts/voice-e2e.ts <url> [blocked]` tests both ways in Chromium.

Every build has its own number in `/version.json`. An open page looks at it every 45 seconds, waits for a quiet moment,
reloads and sits down in the same chair (`src/update.ts`, checked by `scripts/update-e2e.ts`).

The radio plays live streams listed in `shared/radio.ts`; a station must use HTTPS and allow CORS, or it stays silent.
`scripts/radio-e2e.ts <url>` and `scripts/dog-e2e.ts <url>` check the radio and Serdzho's visits in Chromium.

Cars (`shared/cars.ts`): the driver's browser moves the car, the server passes it on, up to four others ride along.
E uses whatever is closest: a table, the bar, a car, the coffee kiosk, Serdzho's leash; add new things to `usable()` in `src/main.ts`.
`scripts/drive-e2e.ts <url>` checks all of that in Chrome, on a freshly started town. The camera at the wheel is `shared/drivecam.ts`: in reverse it rises behind the car, also from your own eyes, and `src/three/guides.ts` draws where the car goes.

Mopeds (`shared/moped.ts`) are cars with a colour of their own: size, seats, engine and bends follow from it. Those for couriers are in `server/mopeds.ts`, one's own is `moped` in the purse, beside `car`. `Mopeds.show()` in `src/moped.ts` gives the picture of one with its riders for both views, also for people who are not players. `TOWN=3121 npx tsx scripts/moped-e2e.ts <url>` rides one in Chrome.

The number in the bottom right corner is `version` from `package.json` and the commit; raise it with every change.

Emil's Anker 90W power bank (`shared/bank.ts`): there is one, and it is in town while somebody named Emil is. Anyone beside him or
at his table can borrow it with B and give it back with B; Emil plugs it into his open laptop, also when it was lent out.
`scripts/bank-e2e.ts <url>` checks it in Chrome.

Who hears whom is decided in `shared/hearing.ts`, by the browser and by the server. Normally you
hear the people around you: clear within 2 metres, gone at 13, less through a wall. The microphone button switches to
"Everyone in town", to hear and talk to all who chose the same. Your own table and car are always at full volume. `scripts/town-voice-e2e.ts <url>` and
`scripts/car-voice-e2e.ts <dev url>` check this, `scripts/near-e2e.ts <url>` checks it in Chromium;
`scripts/crowd.ts <url> 95 20` sends a crowd (use it on a local server, the crowd is visible to everyone).

At a table N (or the button in the table box) is whispering: only the table hears and reads you, until you get up. The browser cuts its
direct links to everybody else and the server passes nothing on. `scripts/whisper-e2e.ts <dev url>` checks it with real voices.

`src/ambient.ts` makes the sounds around you: river, fountain, birds and café are recordings in `src/sounds/`, the market, the engine and
footsteps are made in code. The river is louder at the weirs and comes from the side it is on. The microphone button has the volume.

### Hills

`shared/heights-data.ts` is the real height of the ground, made by `npx tsx art/heights.ts`; it is level around Prolet. `heightAt()` in
`shared/heights.ts` gives it anywhere; walking and driving get slower uphill. The 3D view is still built flat: `src/three/land.ts` lifts
everything on the graphics card, puts houses level on their slope, and draws the real hills around the valley.

### Numbers on the start page

`server/stats.ts` counts visits, drinks, metres and high fives, never names. On the server they are kept in `/var/lib/prolet/stats.json`,
`/api/stats` shows them. Your own numbers (`src/stats.ts`) stay in your browser.

A click on the small map, or M, opens the big one (`src/atlas.ts`): places, and everybody in town by name. Tab shows the scoreboard
(`src/board.ts`): level, what they do, call, mute, and travel to them. K is the microphone.

P takes out the phone (`src/phone.ts`): calls, and everything that does not have to be on the screen all the time (map, work, bag, radio, taxi,
settings, all keys). New things of that kind become an app there (`apps` in `src/main.ts`), not another button; the bar has microphone, chat, phone
and what can be done right now. The server connects calls (`shared/calls.ts`, `server/calls.ts`), one per person; `shared/hearing.ts` lets the two
hear each other however far apart, and only people close by hear the talk. Ring, vibrate or silent is kept in the browser.

Q opens the bag (`shared/bag.ts`, `src/bag.ts`): laptop, power bank, jacket, umbrella, guitar, camera, dog treats, fireworks, and what the
Christmas market sells for denars. What is worn or held is on the Player, so everybody sees it. What runs out is counted on the server (`server/bag.ts`), the rest stays in the browser.
E at the bar talks to the bartender, H (or E, when asked) is a high five (`shared/greet.ts`). `scripts/bag-e2e.ts <url> [3d|map] [people|market|bar]` checks all of it.

A click or a tap on somebody, E in front of them, or G, opens the wheel (`src/wheel.ts` is the menu, `src/friends.ts` what is in it): greet, dance, play, walk along,
give money or a thing, buy a drink. The rules are in `shared/together.ts`, and the server decides (`server/together.ts`): whatever touches somebody
else needs their yes. The poses are in `src/three/together.ts`. `scripts/together-e2e.ts <url> [3d|map] [phone]` checks it with two players.

Map data © OpenStreetMap contributors, ODbL. Mr Black, Буре, Аптека Зегин and Два Другара stand where https://zk.mk lists them.
Surfaces, sky and furniture of the 3D view: Poly Haven (CC0). Bodies, clothes and hair: MakeHuman (CC0).
Heights: Terrain Tiles by Mapzen on AWS, from SRTM (NASA, USGS) and other public sources.
Sounds from Wikimedia Commons: "Forest lawn creek" (Dsw4), "Fountain in toulouse" (aldor), "Restaurant ambience" (stephan), all public domain, and
"Réveil des oiseaux" (Joseph Sardin, CC0).
Letters: Rubik, SIL Open Font License 1.1.
The voice of the voicemail (`src/voicemail.mp3`) is made by a machine, with OmniVoice (k2-fsa), whose model is CC BY-NC 4.0: not for commercial use.

## The app in the stores

`ios/` and `android/` are thin shells ([Capacitor](https://capacitorjs.com)) around the same pages as the web, `mk.kocani.prolet`. The steps for the stores, the texts and the answers for their forms are in [`store/README.md`](store/README.md).

- `npm run app` builds the pages and puts them, with the version from `package.json`, into both. iPhone: `npx cap open ios` (Xcode). Android: the workflow "App for Android" on GitHub, or Android Studio.
- **New versions of the town need no visit to the store.** Every build writes `dist/app/bundle.json`, a list of its files with their hashes. `src/native.ts` looks at it, fetches what changed and reloads, like a tab of the web does (`src/update.ts`). Only a change in `ios/`, `android/` or a plugin needs a new app: raise `SHELL` in `src/native.ts` **and** `vite.config.ts` when the pages need it, and older apps ask for the store.
- `APP` in `src/site.ts` is true inside the app. There: no radio and no signs of carmakers (nobody gave leave), voice and messages only with an account.
- To try another town: `VITE_TOWN=http://localhost:3178 npm run app -- ios`. Run `npm run app` again before a build for the store.

## Looking after people

Reports, blocks and bans: `shared/safety.ts`, `server/safety.ts`, kept in `/var/lib/prolet/safety.json`. Everybody can report and block. Reports go by email, with a link to decide, to `REPORT_TO` (addresses with commas). Three different people within a day make somebody silent until it is decided, for 24 hours at most. Reports are deleted after 90 days. **Without `REPORT_TO` nobody gets the reports.**

In `/etc/prolet.env`: `REPORT_TO`; `REVIEW_LOGIN="address:six digits"`, an account for the people of the stores, who cannot get our emails (take it out after the review); `SITE`, when the town is not at https://prolet.hristijan.dev.

The pages `public/privacy.html`, `terms.html`, `contact.html` and `delete.html` promise things. Whoever changes what is stored, or for how long, changes them too.

## Accounts

Optional: guests play as before. A code by email (six digits, ten minutes, five tries) makes an account and signs in; there are no passwords. `server/accounts.ts` keeps them in `/var/lib/prolet/accounts.json`: hashes of the address, of codes and of sessions, never the address itself. Codes go out through Resend (`server/mail.ts`) with `RESEND_API_KEY` and `MAIL_FROM` from `/etc/prolet.env` on the server; without them the town has guests only. `npx tsx server/dev.ts` prints the code instead. Whoever has an account and leaves stays asleep where they were for three days, and goes on from there.
