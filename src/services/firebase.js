import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Aqui você cola as chaves exatas que o Firebase te deu (mantenha as aspas " ")
const firebaseConfig = {
  apiKey: "AIzaSyDB22FNHwRa5tTqxVLmYROmw9_f7zfBjik",
  authDomain: "abdo-7e422.firebaseapp.com",
  projectId: "abdo-7e422",
  storageBucket: "abdo-7e422.firebasestorage.app",
  messagingSenderId: "1093515309644",
  appId: "1:1093515309644:web:32d91dca844b439efbfae9"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
