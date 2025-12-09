// Initializes Firebase Admin SDK for server-side sending
import admin from "firebase-admin";

if (!admin.apps.length) {
  const serviceAccountBase64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  
  if (!serviceAccountBase64) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 env var not defined");
  }

  try {
    // Decode base64 to JSON string
    const serviceAccountJson = Buffer.from(serviceAccountBase64, 'base64').toString('utf-8');
    
    // Parse JSON to object
    const credentials = JSON.parse(serviceAccountJson);
    
    admin.initializeApp({
      credential: admin.credential.cert(credentials),
    });
    
    console.log("✅ Firebase Admin initialized successfully");
  } catch (error) {
    console.error("❌ Failed to initialize Firebase Admin:", error);
    throw new Error(
      "Invalid FIREBASE_SERVICE_ACCOUNT_BASE64. Make sure it's a valid base64-encoded JSON"
    );
  }
}

export const messaging = admin.messaging();
export default admin;
