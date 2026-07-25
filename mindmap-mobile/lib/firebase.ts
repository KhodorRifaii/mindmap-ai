import { initializeApp, getApps, getApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getFirestore } from "firebase/firestore";
import {
  getAuth,
  initializeAuth,
  getReactNativePersistence,
  type Auth,
} from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

const config = {
  apiKey:      process.env.EXPO_PUBLIC_FIREBASE_API_KEY!,
  projectId:   process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID!,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL!,
};

const app = getApps().length ? getApp() : initializeApp(config);

let auth: Auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  auth = getAuth(app);
}

export const rtdb = getDatabase(app);
export const db   = getFirestore(app);
export { auth };