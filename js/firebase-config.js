/**
 * ========================================
 * Firebase Configuration
 * إعدادات Firebase لمشروع Watch Together
 * ========================================
 */

// ============================================
// ⚠️ Important: Replace with your Firebase config
// ============================================

const firebaseConfig = {
    // TODO: Replace with your Firebase project configuration
    // Get these values from Firebase Console > Project Settings > General
    
    apiKey: "AIzaSyA_bAvWyD7iAY7SJ2KweKz1Lb2qLlOLEBo",
    authDomain: "watch-de2a8.firebaseapp.com",
    projectId: "watch-de2a8",
    storageBucket: "watch-de2a8.firebasestorage.app",
    messagingSenderId: "2005614219",
    appId: "1:2005614219:web:543ed786ce04106e939e8e",
    databaseURL: "https://watch-de2a8-default-rtdb.firebaseio.com/"
};

// Initialize Firebase
let auth, db, realtimeDb;

try {
    // Initialize Firebase App
    firebase.initializeApp(firebaseConfig);
    
    // Initialize services
    auth = firebase.auth();
    db = firebase.firestore();
    realtimeDb = firebase.database();
    
    // Enable Firestore persistence (optional)
    // db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
    //     if (err.code === 'failed-precondition') {
    //         console.warn('Firestore persistence failed: multiple tabs open');
    //     } else if (err.code === 'unimplemented') {
    //         console.warn('Firestore persistence not available in this browser');
    //     }
    // });
    
    console.log('Firebase initialized successfully');
} catch (error) {
    console.error('Firebase initialization error:', error);
}

// ============================================
// Auth Providers
// ============================================

// Google Provider
const googleProvider = new firebase.auth.GoogleAuthProvider();
googleProvider.setCustomParameters({
    prompt: 'select_account'
});

// ============================================
// Helper Functions
// ============================================

/**
 * Get current user
 */
function getCurrentUser() {
    return auth.currentUser;
}

/**
 * Check if user is authenticated
 */
function isAuthenticated() {
    return auth.currentUser !== null;
}

/**
 * Get user data from Firestore
 */
async function getUserData(userId) {
    try {
        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) {
            return userDoc.data();
        }
        return null;
    } catch (error) {
        console.error('Error getting user data:', error);
        return null;
    }
}

/**
 * Create or update user in Firestore
 */
async function saveUserData(userId, data) {
    try {
        await db.collection('users').doc(userId).set(data, { merge: true });
        return true;
    } catch (error) {
        console.error('Error saving user data:', error);
        return false;
    }
}

/**
 * Update user online status
 */
async function updateUserStatus(userId, isOnline) {
    try {
        await db.collection('users').doc(userId).update({
            online: isOnline,
            lastSeen: firebase.firestore.FieldValue.serverTimestamp()
        });
        return true;
    } catch (error) {
        console.error('Error updating user status:', error);
        return false;
    }
}

// ============================================
// Export for use in other files
// ============================================

window.firebaseConfig = firebaseConfig;
window.auth = auth;
window.db = db;
window.realtimeDb = realtimeDb;
window.googleProvider = googleProvider;
