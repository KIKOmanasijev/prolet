# Into the App Store and Google Play

What only a person can do, in this order. Everything else is in the repository.

## 1. Before anything

- [ ] Merge the branch `app-stores` into `main` and release it. The live server answers the app only from then on.
- [ ] In `/etc/prolet.env` on the server: `REPORT_TO`, `REVIEW_LOGIN` (see the main README), and `MAIL_FROM`/`RESEND_API_KEY`, which are there already if accounts work. Restart the town.
- [ ] Write yourself something at `/contact.html` and report somebody once: both emails must arrive.
- [ ] Agree who reads the reports every day. Both stores expect an answer within 24 hours.
- [ ] Decide whose name stands in the stores: a person (the name is public) or a company (needs a D-U-N-S number).
- [ ] The names and signs of real shops: ask them, or change them. The app already leaves out the radio and the signs of carmakers, not the shops.

## 2. Google Play

- [ ] [Play Console](https://play.google.com/console), once 25 USD, with a check of identity.
- [ ] Make a key for uploads and keep it safe, never in this repository:
      `keytool -genkeypair -v -keystore prolet.jks -alias prolet -keyalg RSA -keysize 4096 -validity 10000`
- [ ] On GitHub, Settings, Secrets, Actions: `PROLET_KEYSTORE_BASE64` (`base64 -i prolet.jks`), `PROLET_KEYSTORE_PASSWORD`, `PROLET_KEY_ALIAS`, `PROLET_KEY_PASSWORD`.
- [ ] Run the workflow "App for Android". Its result holds an `.aab` for the store and an `.apk` to try on a phone.
- [ ] New personal accounts: a closed test with at least 12 people for 14 days in a row, then ask for production.

## 3. App Store

- [ ] [Apple Developer Program](https://developer.apple.com/programs/), 99 USD a year.
- [ ] `npm run app`, `npx cap open ios`; Signing & Capabilities: choose the team. Product, Archive, Distribute.
- [ ] TestFlight on real phones first. Try: voice between two phones on mobile data, a headset, a call while the screen is locked, going away and coming back.
- [ ] Only for iPhone for now; on an iPad it runs in the size of a phone.

## 4. Texts

| | Macedonian | English |
| --- | --- | --- |
| Name | Пролет | Пролет |
| Subtitle | Шетај, вози, разговарај | Walk, drive, talk |
| Short text | Кочани во џеб: шетај, вози, работи и разговарај со луѓе. | Kočani in your pocket: walk, drive, work and talk with people. |

**Опис.** Добре дојде во Пролет! Кочани е тука: кафето, паркот, чаршијата и улиците што ги знаеш. Прошетај, седни на кафе, возете се заедно, најди работа, отвори свое место, играј фудбал или табла. Со профил можеш и да зборуваш со луѓето околу тебе. Играта е бесплатна, без реклами и без купување. За 16 години нагоре.

**Description.** Welcome to Prolet! A small online town after Kočani in Macedonia: the café, the park, the shops and the streets. Walk around, have a coffee, drive together, find a job, open your own place, play football or backgammon. With an account you can talk with the people around you. Free, no ads, nothing to buy. The game is in Macedonian. For ages 16 and up.

Category: games, role playing / simulation. Pictures: `icon-512.png`, `feature-1024x500.png`, and for Google the four in `shots/` (1920 × 1080). Still to make for Apple: 3 to 8 pictures of the game, **by day**, because the town has the real time (iPhone 6.9": 2868 × 1320, in the simulator with Cmd+S).
Links: `/privacy.html`, `/contact.html` (support), `/delete.html` (deletion of an account).

## 5. Answers for the forms

- **Data collected**, all only for the game itself, none for ads or tracking: the name chosen in the game (Google counts a nickname as "Name"), email address (stored as a hash only), user id, voice (passed on, not recorded; voicemail 14 days), messages (passed on; kept only in a report, 90 days), the note written with a report (90 days), game progress. Shared with nobody. Sent encrypted. People can ask for deletion.
- **Content by users**: yes, text and voice, not checked in advance; filter, report, block, moderators. Not only among friends.
- **Age**: answer honestly that there is open chat between strangers. Also: mild violence **yes** (players can hit each other with fists; with little health there is blood at the edge of the screen: say **yes, a little blood**), gambling with real money no, simulated gambling: backgammon and night races with stakes in coins of the game, so **yes, infrequent** (betting on who wins a race is not in the app: it alone made it 18+; keep it out, see `bets` in `server/room.ts`); alcohol: a bar and a café, **yes, mild**; tobacco: people who smoke are seen, **yes, mild**.
- **Encryption** (Apple): only the usual HTTPS; already answered in the app.
- **Purchases, ads**: none.

## 6. Note for the reviewers

> Prolet is an online game set in a small Macedonian town. The interface is in Macedonian. To enter, type any name and tap the green button. Use the stick on the left to walk.
>
> Voice and messages need an account. Tap the underlined line under the character, enter the address and then the code given in the sign-in fields of this form; no email is sent for this account.
>
> Safety: tap the phone (top left), then „Луѓе“ (People). Every person has „Пријави“ (Report); tapping a player also offers „Блокирај“ (Block). Offensive words are covered. Reports are read within 24 hours and people can be silenced or removed. Rules and privacy: phone, „Безбедност“ (Safety). Delete the account: phone, your name, „Избриши го профилот“.
>
> The microphone is off until the player turns it on. Background audio keeps a voice call with other players going while the screen is locked. The app gets corrections of its own web content from our server; its purpose and features do not change by that.

## 7. What may go wrong

- **Apple 1.2**: open chat between strangers gets a strict look. That is why it needs an account in the app.
- **Apple 4.2** ("just a website"): point at voice, calls, vibration and playing in full screen.
- **Apple 5.2 / Google, brands**: shops with real names. See 1.
- Calls arrive only while the app is open. Push messages would need a Firebase project and a key from Apple.
