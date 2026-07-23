import { initializeApp, getApps, getApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const config = {
  apiKey:      process.env.EXPO_PUBLIC_FIREBASE_API_KEY!,
  projectId:   process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID!,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL!,
};

const app  = getApps().length ? getApp() : initializeApp(config);

export const rtdb = getDatabase(app);
export const db   = getFirestore(app);
export const auth = getAuth(app);