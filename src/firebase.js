import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore"; 

const firebaseConfig = {
  apiKey: "AIzaSyDE2RTXggl0uIp94YhWEyp-CDAaIXqfwdQ",
  authDomain: "kemeet-0511.firebaseapp.com",
  projectId: "kemeet-0511",
  storageBucket: "kemeet-0511.firebasestorage.app",
  messagingSenderId: "272184983865",
  appId: "1:272184983865:web:83b0d3775389c418e168e8",
  measurementId: "G-1W6Y42743L"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

//Force Google to ask for account selection every time
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const db = getFirestore(app);