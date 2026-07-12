import { initializeApp, getApps, cert, App } from "firebase-admin/app";
import { getDatabase } from "firebase-admin/database";
import { getMessaging } from "firebase-admin/messaging";
 
let adminApp: App;
 
function getAdminApp(): App {
  if (getApps().length > 0) return getApps()[0];
 
  adminApp = initializeApp({
    credential: cert({
      projectId:   process.env.FIREBASE_PROJECT_ID!,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL!,
      privateKey:  process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
    }),
    databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL!,
  });
 
  return adminApp;
}
 
export const adminRtdb = () => getDatabase(getAdminApp());
 
export const adminMessaging = () => getMessaging(getAdminApp());
 
