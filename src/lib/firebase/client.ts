// Initializes Firebase client (browser) SDK
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';


let firebaseApp: FirebaseApp | undefined;


export function getFirebaseClientApp() {
if (!firebaseApp) {
const config = {
apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};


if (!getApps().length) firebaseApp = initializeApp(config);
}
return firebaseApp!;
}