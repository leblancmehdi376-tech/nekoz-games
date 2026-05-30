import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyDSJhtHO5DjaagPYOk6p06qsl7xHBxE_A4",
  authDomain: "nekoz-crossplay.firebaseapp.com",
  projectId: "nekoz-crossplay",
  storageBucket: "nekoz-crossplay.appspot.com",
  messagingSenderId: "1089879609902",
  appId: "1:1089879609902:web:83fc95a75af5af557a45bf"
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
