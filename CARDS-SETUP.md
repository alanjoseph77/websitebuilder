# Switching on Christmas cards (studio.otaga.in/card)

The cards page lives in `public/card`. It uses the Realtime Database you already have (the one the museum invites
and gifts use) plus Firebase **anonymous sign-in**, which visitors never see. Sign-in is what lets the database rules
make sure that only you can change your own note, and only the person who made a card can hide notes or delete it.

It takes about five minutes.

1. **Get the web key** (skip if you already did this for SHARING-SETUP.md). Open https://console.firebase.google.com,
   choose the `otagastudio` project, then **Project settings**. Under **Your apps**, add a **Web app** if there isn't
   one, and copy the value of `apiKey`. Paste it into `src/cloud/config.js`, between the quotes after `apiKey:`.
   The cards page reads it from there (see `vite.config.js`), so there is nothing else to paste.
2. **Turn on anonymous sign-in.** In the console, open **Authentication**, choose **Get started** if asked, then
   **Sign-in method**, **Anonymous**, switch it on and save.
3. **Publish the rules.** `npm run deploy` already deploys `database.rules.json`, which now includes `cards`.
   To publish only the rules: `npx firebase-tools deploy --only database --project otagastudio`.
4. **Try it.** Run `npm run dev`, open http://localhost:5173/card/, make a card, and open the link in a private window
   to sign it as someone else.

Until steps 1 and 2 are done, the page still works for trying the designs ("Try it" on each design), but the
**Create card** button stays off and says sharing is being set up.

## Good to know

- The web key is not a password. It is meant to be public; the rules in `database.rules.json` protect the data.
- Words and notes are locked (AES-GCM) in the browser before upload, and the key is only in the link after the `#`,
  which browsers never send to a server. If a link is lost, the card cannot be read.
- Signing closes on 31 January. After that the card is read-only, so the person it's for can still open it and read
  every note. A year after signing closes, the rules stop anyone opening it. Cards stay in the database until you
  delete them, for example in the console under **Realtime Database**, `cards`. They are small (a card with 30 notes
  is well under 1 MB).
- Only the person who made a card can change its design or hide notes, and nobody, the maker included, can change
  someone else's note.
- Each device can make one new card every 30 seconds (`cardMakers` in the rules), so one visitor can't flood the
  database with cards. For more protection against scripts, you can switch on **App Check** for the Realtime Database
  in the Firebase console.
- The card's maker is remembered on the device that made it. Opening the card on another device works for reading and
  signing, but hiding notes and deleting only work from the original device.
- To change the Instagram handle shown on pictures and captions, edit `HANDLE` near the top of `public/card/card.js`.
- `public/card/app.js` is the bundled 3D card (three.js included). Its images are in `public/card/img`.
