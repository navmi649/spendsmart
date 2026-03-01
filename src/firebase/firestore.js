import { db } from './config';
import {
    doc,
    getDoc,
    setDoc,
    collection,
    addDoc,
    getDocs,
    deleteDoc,
    query,
    orderBy
} from "firebase/firestore";

export const getUserProfile = async (userId) => {
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
        return snap.data();
    }
    return null;
};

export const saveUserProfile = async (userId, data) => {
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, data, { merge: true });
    return data;
};

export const addExpense = async (userId, expenseData) => {
    const expensesRef = collection(db, 'users', userId, 'expenses');
    const expenseToSave = {
        ...expenseData,
        createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(expensesRef, expenseToSave);
    return { id: docRef.id, ...expenseToSave };
};

export const getExpenses = async (userId) => {
    const expensesRef = collection(db, 'users', userId, 'expenses');
    const q = query(expensesRef, orderBy('createdAt', 'desc'));

    const querySnapshot = await getDocs(q);
    const expenses = [];
    querySnapshot.forEach((doc) => {
        expenses.push({ id: doc.id, ...doc.data() });
    });

    return expenses;
};

export const deleteExpense = async (userId, expenseId) => {
    const expenseRef = doc(db, 'users', userId, 'expenses', expenseId);
    await deleteDoc(expenseRef);
    return true;
};
