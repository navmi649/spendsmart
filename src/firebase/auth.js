import { auth } from './config';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    updateProfile,
    signOut as firebaseSignOut
} from "firebase/auth";

export { auth }; // Export auth instance so AuthContext can use onAuthStateChanged

export const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    return { user: result.user };
};

export const registerWithEmail = async (name, email, password) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
        await updateProfile(result.user, { displayName: name });
    }
    return { user: result.user };
};

export const signInWithEmail = async (email, password) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return { user: result.user };
};

export const signOut = async () => {
    await firebaseSignOut(auth);
};
