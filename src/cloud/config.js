/*
 * Online storage for shared photos (Cloud Firestore).
 *
 * To switch it on, follow SHARING-SETUP.md, then paste your web app's apiKey between the quotes below.
 * This key only names your Firebase project and is meant to be public. firestore.rules does the protecting.
 * While it is empty, photos stay on the device that added them.
 */
export const firebase = {
  projectId: 'otagastudio',
  apiKey: 'AIzaSyCK38lLxwBWviWN1JCTKbZRfJT08OkwZKA',
}
