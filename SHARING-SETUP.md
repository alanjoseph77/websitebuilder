# Switching on shared photos

Photos and museum sharing need a small online database. It takes about five minutes.

1. **Create the database.** Open https://console.firebase.google.com, choose the `otagastudio` project, then **Firestore Database** and **Create database**. Keep the name `(default)`, pick a location near your visitors (Mumbai is `asia-south1`) and choose **production mode**.
2. **Add the safety rules.** In this folder, run:

   ```
   npx firebase-tools deploy --only firestore:rules --project otagastudio
   ```

   Or open the **Rules** tab of the database, replace everything there with the contents of `firestore.rules`, and publish.
3. **Get the web key.** In **Project settings**, under **Your apps**, add a **Web app** if there isn't one. Copy the value of `apiKey`.
4. **Paste it** into `src/cloud/config.js`, between the quotes after `apiKey:`. Save.
5. Run `npm run dev`, make a surprise walk with one photo, copy the link, and open it on another device.

This web key is not a password. It ends up in every visitor's browser, and the rules from step 2 are what protect the data. Do not skip that step.

Photos are locked before they leave the browser, and the key is only in the link. If someone loses the link, the photos cannot be recovered from the database.
