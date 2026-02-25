/**
 * ========================================
 * Main Application Module
 * التطبيق الرئيسي
 * ========================================
 */

// ============================================
// App Initialization
// ============================================

/**
 * Initialize splash screen
 */
function initSplashScreen() {
    const splashScreen = document.getElementById('splashScreen');
    
    if (!splashScreen) return;
    
    // Keep the splash screen visible - it's the main landing page!
    // Just set up the buttons functionality
    
    // Set up skip button - just hide it, keep splash visible
    const skipBtn = document.getElementById('skipBtn');
    if (skipBtn) {
        skipBtn.addEventListener('click', () => {
            // Just hide the skip button, keep splash visible
            skipBtn.style.display = 'none';
        });
    }
    
    // Set up auth buttons
    const googleLoginBtn = document.getElementById('googleLoginBtn');
    if (googleLoginBtn) {
        googleLoginBtn.addEventListener('click', () => {
            // Check if Firebase is configured
            if (!isFirebaseConfigured()) {
                alert('الرجاء إعداد مفاتيح Firebase أولاً!');
                return;
            }
            signInWithGoogle();
        });
    }
    
    const emailLoginBtn = document.getElementById('emailLoginBtn');
    if (emailLoginBtn) {
        emailLoginBtn.addEventListener('click', () => {
            window.location.href = 'login.html';
        });
    }
}

/**
 * Check if Firebase is configured
 */
function isFirebaseConfigured() {
    // Check if API key is the placeholder
    if (window.firebaseConfig && window.firebaseConfig.apiKey === 'YOUR_API_KEY') {
        return false;
    }
    return true;
}

/**
 * Try to check auth and redirect (non-blocking)
 */
function tryCheckAuthAndRedirect() {
    // Only try if Firebase is properly configured
    if (!isFirebaseConfigured()) {
        console.log('Firebase not configured, showing login options');
        showMainUI();
        return;
    }
    
    // Try to check auth state
    try {
        if (auth && auth.currentUser) {
            // User is signed in, redirect to room
            console.log('User already signed in, redirecting...');
            showMainUI();
            setTimeout(() => {
                window.location.href = 'room.html';
            }, 500);
        } else {
            // No user, show auth buttons
            showMainUI();
        }
    } catch (error) {
        console.log('Firebase not available, showing login options');
        showMainUI();
    }
}

/**
 * Show main UI (hide splash, show auth options)
 */
function showMainUI() {
    const splashScreen = document.getElementById('splashScreen');
    const authButtons = document.querySelector('.auth-buttons');
    const loadingContainer = document.querySelector('.loading-container');
    
    // Make sure auth buttons are visible - add 'visible' class
    if (authButtons) {
        authButtons.classList.add('visible');
    }
    
    // Hide loading
    if (loadingContainer) {
        loadingContainer.style.display = 'none';
    }
    
    // Animate out splash after a short delay
    if (splashScreen) {
        splashScreen.classList.add('hidden');
        
        setTimeout(() => {
            splashScreen.style.display = 'none';
            // Also remove from DOM to prevent any issues
            splashScreen.remove();
        }, 500);
    }
}

/**
 * Hide splash screen with animation
 */
function hideSplashScreen() {
    showMainUI();
}

/**
 * Initialize login page
 */
function initLoginPage() {
    // Initialize theme
    initTheme();
    
    // Set up form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            
            await signInWithEmail(email, password);
        });
    }
    
    // Set up Google sign in
    const googleBtn = document.getElementById('googleBtn');
    if (googleBtn) {
        googleBtn.addEventListener('click', () => {
            signInWithGoogle();
        });
    }
    
    // Set up password toggle
    const passwordToggle = document.getElementById('passwordToggle');
    if (passwordToggle) {
        passwordToggle.addEventListener('click', () => {
            const passwordInput = document.getElementById('password');
            const eyeOpen = passwordToggle.querySelector('.eye-open');
            const eyeClosed = passwordToggle.querySelector('.eye-closed');
            
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                if (eyeOpen) eyeOpen.style.display = 'none';
                if (eyeClosed) eyeClosed.style.display = 'block';
            } else {
                passwordInput.type = 'password';
                if (eyeOpen) eyeOpen.style.display = 'block';
                if (eyeClosed) eyeClosed.style.display = 'none';
            }
        });
    }
    
    // Hide error on input
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    
    if (emailInput) {
        emailInput.addEventListener('input', hideError);
    }
    if (passwordInput) {
        passwordInput.addEventListener('input', hideError);
    }
}

/**
 * Initialize register page
 */
function initRegisterPage() {
    // Initialize theme
    initTheme();
    
    // Set up form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            
            // Validate passwords match
            if (password !== confirmPassword) {
                showError('كلمات المرور غير متطابقة');
                return;
            }
            
            // Validate password length
            if (password.length < 6) {
                showError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
                return;
            }
            
            // Check terms agreement
            const agreeTerms = document.getElementById('agreeTerms');
            if (agreeTerms && !agreeTerms.checked) {
                showError('يجب الموافقة على الشروط والأحكام');
                return;
            }
            
            await registerWithEmail(name, email, password);
        });
    }
    
    // Set up Google sign in
    const googleBtn = document.getElementById('googleBtn');
    if (googleBtn) {
        googleBtn.addEventListener('click', () => {
            signInWithGoogle();
        });
    }
    
    // Set up password toggle
    setupPasswordToggles();
    
    // Hide error on input
    const inputs = document.querySelectorAll('.form-input');
    inputs.forEach(input => {
        input.addEventListener('input', hideError);
    });
}

/**
 * Setup password toggles
 */
function setupPasswordToggles() {
    const passwordToggles = document.querySelectorAll('.password-toggle');
    
    passwordToggles.forEach(toggle => {
        toggle.addEventListener('click', () => {
            // Find the input in the same form-input-group
            const inputGroup = toggle.closest('.form-input-group');
            const input = inputGroup?.querySelector('input[type="password"], input[type="text"]');
            
            if (!input) return;
            
            const eyeOpen = toggle.querySelector('.eye-open');
            const eyeClosed = toggle.querySelector('.eye-closed');
            
            if (input.type === 'password') {
                input.type = 'text';
                if (eyeOpen) eyeOpen.style.display = 'none';
                if (eyeClosed) eyeClosed.style.display = 'block';
            } else {
                input.type = 'password';
                if (eyeOpen) eyeOpen.style.display = 'block';
                if (eyeClosed) eyeClosed.style.display = 'none';
            }
        });
    });
}

/**
 * Initialize room page
 */
function initRoomPage() {
    // Initialize theme
    initTheme();
    
    // Initialize video player
    initVideoPlayer();
    
    // Initialize room (this will also init chat when room is joined)
    window.initRoomPage = initRoomPage;
    
    // Listen for room join to init chat
    window.addEventListener('roomJoined', () => {
        initChat();
    });
    
    // User signed in event
    window.addEventListener('userSignedIn', () => {
        const userData = JSON.parse(localStorage.getItem('userData'));
        updateUserUI(userData);
    });
    
    // User signed out event
    window.addEventListener('userSignedOut', () => {
        window.location.href = 'login.html';
    });
}

// ============================================
// Theme Management
// ============================================

/**
 * Initialize theme
 */
function initTheme() {
    // Check for saved theme preference or use system preference
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    const theme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    
    // Apply theme
    document.documentElement.setAttribute('data-theme', theme);
    
    // Set up theme toggle button
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
}

/**
 * Toggle theme
 */
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    // Apply new theme
    document.documentElement.setAttribute('data-theme', newTheme);
    
    // Save preference
    localStorage.setItem('theme', newTheme);
}

// ============================================
// Utility Functions
// ============================================

/**
 * Show error message (global)
 */
function showError(message) {
    // Try to use existing error message element
    const errorMessage = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');
    
    if (errorMessage && errorText) {
        errorText.textContent = message;
        errorMessage.style.display = 'flex';
        
        // Auto hide after 5 seconds
        setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 5000);
    } else {
        // Fallback to alert
        alert(message);
    }
}

/**
 * Hide error message (global)
 */
function hideError() {
    const errorMessage = document.getElementById('errorMessage');
    if (errorMessage) {
        errorMessage.style.display = 'none';
    }
}

/**
 * Update user UI
 */
function updateUserUI(userData) {
    if (!userData) return;
    
    const userAvatar = document.getElementById('userAvatar');
    const userAvatarPlaceholder = document.getElementById('userAvatarPlaceholder');
    const userName = document.getElementById('userName');
    
    if (userAvatar && userAvatarPlaceholder && userName) {
        if (userData.photoURL) {
            userAvatar.src = userData.photoURL;
            userAvatar.style.display = 'block';
            userAvatarPlaceholder.style.display = 'none';
        } else {
            userAvatar.style.display = 'none';
            userAvatarPlaceholder.style.display = 'flex';
            userAvatarPlaceholder.textContent = userData.displayName ? userData.displayName.charAt(0) : 'ع';
        }
        
        userName.textContent = userData.displayName || 'مستخدم';
    }
}

// ============================================
// Preloader
// ============================================

/**
 * Show preloader
 */
function showPreloader() {
    const preloader = document.getElementById('preloader');
    if (preloader) {
        preloader.style.display = 'flex';
    }
}

/**
 * Hide preloader
 */
function hidePreloader() {
    const preloader = document.getElementById('preloader');
    if (preloader) {
        preloader.style.display = 'none';
    }
}

// ============================================
// Handle Page Visibility
// ============================================

// Handle tab visibility changes
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        // Page is hidden
        console.log('Page hidden');
    } else {
        // Page is visible
        console.log('Page visible');
    }
});

// Handle beforeunload
window.addEventListener('beforeunload', (event) => {
    // Check if user is in a room
    if (currentRoom) {
        // Optionally ask for confirmation
        // event.returnValue = 'هل أنت متأكد من المغادرة؟';
    }
});

// ============================================
// Global Error Handling
// ============================================

// Handle uncaught errors
window.addEventListener('error', (event) => {
    console.error('Uncaught error:', event.error);
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
});

// ============================================
// Export functions for global use
// ============================================

window.initSplashScreen = initSplashScreen;
window.initLoginPage = initLoginPage;
window.initRegisterPage = initRegisterPage;
window.initRoomPage = initRoomPage;
window.initTheme = initTheme;
window.toggleTheme = toggleTheme;
window.showPreloader = showPreloader;
window.hidePreloader = hidePreloader;
window.showError = showError;
window.hideError = hideError;
