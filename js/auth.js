/**
 * ========================================
 * Authentication Module
 * نظام المصادقة
 * ========================================
 */

// Auth state listener
let authStateListener = null;

/**
 * Show loading indicator
 */
function showLoading() {
    const submitBtn = document.getElementById('submitBtn');
    if (submitBtn) {
        submitBtn.disabled = true;
        const btnText = submitBtn.querySelector('.btn-text');
        const spinner = submitBtn.querySelector('.spinner');
        
        if (btnText) btnText.style.display = 'none';
        if (spinner) spinner.style.display = 'block';
    }
    
    // Also show global loading
    showGlobalLoading();
}

/**
 * Hide loading indicator
 */
function hideLoading() {
    const submitBtn = document.getElementById('submitBtn');
    if (submitBtn) {
        submitBtn.disabled = false;
        const btnText = submitBtn.querySelector('.btn-text');
        const spinner = submitBtn.querySelector('.spinner');
        
        if (btnText) btnText.style.display = 'block';
        if (spinner) spinner.style.display = 'none';
    }
    
    // Hide global loading
    hideGlobalLoading();
}

/**
 * Show global loading overlay
 */
function showGlobalLoading() {
    let loader = document.getElementById('globalLoader');
    if (!loader) {
        loader = document.createElement('div');
        loader.id = 'globalLoader';
        loader.innerHTML = `
            <div class="loader-overlay">
                <div class="loader-spinner"></div>
                <p>جاري التحميل...</p>
            </div>
        `;
        loader.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            direction: rtl;
        `;
        document.body.appendChild(loader);
    }
    loader.style.display = 'flex';
}

/**
 * Hide global loading overlay
 */
function hideGlobalLoading() {
    const loader = document.getElementById('globalLoader');
    if (loader) {
        loader.style.display = 'none';
    }
}

/**
 * Show error message - مع تفاصيل أكثر
 */
function showError(message, details = '') {
    const errorMessage = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');
    
    let fullMessage = message;
    if (details) {
        fullMessage = message + '\n' + details;
    }
    
    if (errorMessage && errorText) {
        errorText.textContent = fullMessage;
        errorMessage.style.display = 'flex';
        
        // Auto hide after 8 seconds (أطول لإظهار التفاصيل)
        setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 8000);
    } else {
        alert(fullMessage);
    }
    
    // Also log to console for debugging
    console.log('Error:', fullMessage);
}

/**
 * Hide error message
 */
function hideError() {
    const errorMessage = document.getElementById('errorMessage');
    if (errorMessage) {
        errorMessage.style.display = 'none';
    }
}

/**
 * Check if Firebase is properly configured
 */
function isFirebaseConfigured() {
    if (!window.firebaseConfig) {
        return false;
    }
    // Check if using placeholder values
    if (window.firebaseConfig.apiKey === 'YOUR_API_KEY' || 
        window.firebaseConfig.apiKey === '' ||
        !window.firebaseConfig.apiKey) {
        return false;
    }
    return true;
}

/**
 * Initialize authentication
 */
function initAuth() {
    // Check if Firebase is initialized
    if (!window.auth) {
        console.error('Firebase auth not initialized');
        showError('Firebase غير مُهيأ', 'تحقق من ملف firebase-config.js');
        return;
    }
    
    console.log('Auth initializing...');
    
    // Set up auth state observer
    auth.onAuthStateChanged((user) => {
        if (user) {
            console.log('User is signed in:', user.uid, user.email);
            handleUserSignIn(user);
        } else {
            console.log('No user signed in');
            handleUserSignOut();
        }
    }, (error) => {
        console.error('Auth state error:', error);
        showError('خطأ في نظام المصادقة', error.message);
    });
}

/**
 * Handle user sign in
 */
async function handleUserSignIn(user) {
    try {
        // Get or create user data
        const userData = await getUserData(user.uid);
        
        if (!userData) {
            // Create new user profile
            const newUserData = {
                uid: user.uid,
                displayName: user.displayName || 'مستخدم جديد',
                email: user.email,
                photoURL: user.photoURL || null,
                online: true,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                roomsCreated: 0,
                roomsJoined: 0
            };
            
            await saveUserData(user.uid, newUserData);
            
            // Store user data in localStorage for quick access
            localStorage.setItem('userData', JSON.stringify(newUserData));
            console.log('New user created:', newUserData.displayName);
        } else {
            // Update online status
            await updateUserStatus(user.uid, true);
            
            // Update stored user data
            localStorage.setItem('userData', JSON.stringify(userData));
            console.log('Existing user:', userData.displayName);
        }
        
        // Dispatch custom event
        window.dispatchEvent(new CustomEvent('userSignedIn', { detail: { user } }));
    } catch (error) {
        console.error('Error in handleUserSignIn:', error);
    }
}

/**
 * Handle user sign out
 */
async function handleUserSignOut() {
    try {
        const userData = JSON.parse(localStorage.getItem('userData'));
        
        if (userData && userData.uid) {
            await updateUserStatus(userData.uid, false);
        }
        
        localStorage.removeItem('userData');
        
        // Dispatch custom event
        window.dispatchEvent(new CustomEvent('userSignedOut'));
    } catch (error) {
        console.error('Error in handleUserSignOut:', error);
    }
}

/**
 * Sign in with Google - مع معالجة أفضل للأخطاء
 */
async function signInWithGoogle() {
    try {
        console.log('Starting Google sign in...');
        showLoading();
        
        // Check if auth is available
        if (!auth) {
            throw new Error('Firebase Auth غير مُهيأ');
        }
        
        const result = await auth.signInWithPopup(googleProvider);
        
        console.log('Google sign in successful:', result.user);
        
        // Redirect to home page (index.html)
        window.location.href = 'index.html';
        
        return result.user;
    } catch (error) {
        console.error('Google sign in error:', error);
        
        let errorMessage = 'حدث خطأ أثناء تسجيل الدخول';
        let errorDetails = '';
        
        switch (error.code) {
            case 'auth/popup-closed-by-user':
                errorMessage = 'تم إغلاق نافذة تسجيل الدخول';
                break;
            case 'auth/account-exists-with-different-credential':
                errorMessage = 'يوجد حساب مرتبط ببيانات مختلفة';
                errorDetails = 'قد يكون لديك حساب مسجل ببريد إلكتروني مختلف';
                break;
            case 'auth/network-request-failed':
                errorMessage = 'فشل الاتصال بالخادم';
                errorDetails = 'تحقق من اتصالك بالإنترنت';
                break;
            case 'auth/cancelled-popup-request':
                errorMessage = 'تم إلغاء الطلب';
                break;
            case 'auth/operation-not-allowed':
                errorMessage = 'طريقة تسجيل الدخول غير مُفعّلة';
                errorDetails = 'يجب تفعيل Google Sign-In في Firebase Console';
                break;
            case 'auth/unauthorized-domain':
                errorMessage = 'النطاق غير مُصرّح به';
                errorDetails = 'أضف نطاق موقعك في Firebase Console > Authentication > إعدادات_sign-in';
                break;
            case 'auth/timeout':
                errorMessage = 'انتهت مهلة الطلب';
                errorDetails = 'حاول مرة أخرى';
                break;
            default:
                errorMessage = 'حدث خطأ أثناء تسجيل الدخول';
                errorDetails = error.message || '';
        }
        
        showError(errorMessage, errorDetails);
        return null;
    } finally {
        hideLoading();
    }
}

/**
 * Sign in with email and password
 */
async function signInWithEmail(email, password) {
    try {
        showLoading();
        
        const result = await auth.signInWithEmailAndPassword(email, password);
        
        console.log('Email sign in successful:', result.user);
        
        // Redirect to home page (index.html)
        window.location.href = 'index.html';
        
        return result.user;
    } catch (error) {
        console.error('Email sign in error:', error);
        
        let errorMessage = 'حدث خطأ أثناء تسجيل الدخول';
        
        switch (error.code) {
            case 'auth/invalid-email':
                errorMessage = 'البريد الإلكتروني غير صالح';
                break;
            case 'auth/user-disabled':
                errorMessage = 'هذا الحساب معطل';
                break;
            case 'auth/user-not-found':
                errorMessage = 'لا يوجد حساب بهذا البريد الإلكتروني';
                break;
            case 'auth/wrong-password':
                errorMessage = 'كلمة المرور غير صحيحة';
                break;
            case 'auth/invalid-credential':
                errorMessage = 'بيانات الاعتماد غير صالحة';
                break;
        }
        
        showError(errorMessage);
        return null;
    } finally {
        hideLoading();
    }
}

/**
 * Register with email and password
 */
async function registerWithEmail(name, email, password) {
    try {
        showLoading();
        
        // Create user
        const result = await auth.createUserWithEmailAndPassword(email, password);
        
        // Update profile with name
        await result.user.updateProfile({
            displayName: name
        });
        
        // Create user data in Firestore
        const userData = {
            uid: result.user.uid,
            displayName: name,
            email: email,
            photoURL: null,
            online: true,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            roomsCreated: 0,
            roomsJoined: 0
        };
        
        await saveUserData(result.user.uid, userData);
        
        console.log('Registration successful:', result.user);
        
        // Send email verification
        await result.user.sendEmailVerification();
        
        // Redirect to home page (index.html)
        window.location.href = 'index.html';
        
        return result.user;
    } catch (error) {
        console.error('Registration error:', error);
        
        let errorMessage = 'حدث خطأ أثناء إنشاء الحساب';
        
        switch (error.code) {
            case 'auth/email-already-in-use':
                errorMessage = 'البريد الإلكتروني مستخدم بالفعل';
                break;
            case 'auth/invalid-email':
                errorMessage = 'البريد الإلكتروني غير صالح';
                break;
            case 'auth/weak-password':
                errorMessage = 'كلمة المرور ضعيفة جداً';
                break;
            case 'auth/network-request-failed':
                errorMessage = 'فشل الاتصال بالخادم';
                break;
        }
        
        showError(errorMessage);
        return null;
    } finally {
        hideLoading();
    }
}

/**
 * Sign out
 */
async function signOut() {
    try {
        await auth.signOut();
        console.log('Sign out successful');
        
        // Redirect to index
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Sign out error:', error);
        showError('حدث خطأ أثناء تسجيل الخروج');
    }
}

/**
 * Reset password
 */
async function resetPassword(email) {
    try {
        showLoading();
        
        await auth.sendPasswordResetEmail(email);
        
        alert('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني');
        return true;
    } catch (error) {
        console.error('Password reset error:', error);
        
        let errorMessage = 'حدث خطأ أثناء إرسال رابط إعادة التعيين';
        
        switch (error.code) {
            case 'auth/invalid-email':
                errorMessage = 'البريد الإلكتروني غير صالح';
                break;
            case 'auth/user-not-found':
                errorMessage = 'لا يوجد حساب بهذا البريد الإلكتروني';
                break;
        }
        
        showError(errorMessage);
        return false;
    } finally {
        hideLoading();
    }
}

// ============================================
// Initialize on page load
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Initialize auth
    initAuth();
});

// Export functions
window.signInWithGoogle = signInWithGoogle;
window.signInWithEmail = signInWithEmail;
window.registerWithEmail = registerWithEmail;
window.signOut = signOut;
window.resetPassword = resetPassword;
