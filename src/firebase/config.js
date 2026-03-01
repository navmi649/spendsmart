import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, enableMultiTabIndexedDbPersistence } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyBAeJlMLrZmOhGsqhg5nV8raMoMfERW_x0",
    authDomain: "trackerapp-53df1.firebaseapp.com",
    projectId: "trackerapp-53df1",
    storageBucket: "trackerapp-53df1.firebasestorage.app",
    messagingSenderId: "930969737635",
    appId: "1:930969737635:web:638dabf2ba61e1c771a216",
    measurementId: "G-WNYYXK1R6N"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Enable offline persistence
enableMultiTabIndexedDbPersistence(db).catch((err) => {
    if (err.code === 'failed-precondition') {
        console.warn('Multiple tabs open, persistence can only be enabled in one tab at a time.');
    } else if (err.code === 'unimplemented') {
        console.warn('The current browser does not support all of the features required to enable persistence.');
    }
});
