/**
 * Chat Module
 * الدردشة الفورية
 */

// Chat state
let chatMessages = [];
let chatListener = null;
let chatInitialized = false;

/**
 * Initialize chat
 */
function initChat() {
    if (!window.currentRoom) {
        console.log('No room, skipping chat initialization');
        return;
    }
    
    if (chatInitialized) {
        console.log('Chat already initialized');
        return;
    }
    
    console.log('Initializing chat for room:', window.currentRoom.id);
    
    // Set up chat event listeners
    setupChatListeners();
    
    // Load existing messages
    loadChatMessages();
    
    chatInitialized = true;
}

/**
 * Setup chat event listeners
 */
function setupChatListeners() {
    const chatInput = document.getElementById('chatInput');
    const chatSendBtn = document.getElementById('chatSendBtn');
    
    console.log('Setting up chat listeners, input:', !!chatInput, 'btn:', !!chatSendBtn);
    
    // Send message on button click
    if (chatSendBtn) {
        chatSendBtn.addEventListener('click', () => {
            console.log('Send button clicked');
            sendChatMessage();
        });
    }
    
    // Send message on Enter key
    if (chatInput) {
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                console.log('Enter pressed');
                sendChatMessage();
            }
        });
        
        // Enable/disable send button based on input
        chatInput.addEventListener('input', () => {
            if (chatSendBtn) {
                const shouldEnable = chatInput.value.trim().length > 0;
                chatSendBtn.disabled = !shouldEnable;
                console.log('Input changed, btn enabled:', shouldEnable);
            }
        });
    }
}

/**
 * Load chat messages from Firebase
 */
function loadChatMessages() {
    if (!window.currentRoom) return;
    
    const roomId = window.currentRoom.id;
    console.log('Loading chat messages for room:', roomId);
    
    // Listen to chat messages in real-time
    const messagesRef = realtimeDb.ref(`chats/${roomId}/messages`);
    
    // Limit to last 100 messages
    messagesRef.orderByChild('timestamp').limitToLast(100).on('child_added', (snapshot) => {
        const message = snapshot.val();
        message.id = snapshot.key;
        
        console.log('New message received:', message);
        
        // Add to messages array
        chatMessages.push(message);
        
        // Add message to UI
        addMessageToUI(message);
        
        // Scroll to bottom
        scrollToBottom();
    });
    
    // Store listener reference
    chatListener = messagesRef;
}

/**
 * Send chat message
 */
async function sendChatMessage() {
    const chatInput = document.getElementById('chatInput');
    const messageText = chatInput?.value.trim();
    
    console.log('Trying to send message:', messageText);
    
    if (!messageText) {
        console.log('Cannot send: empty message');
        return;
    }
    
    if (!window.currentRoom) {
        console.log('Cannot send: no room');
        alert('لا توجد غرفة');
        return;
    }
    
    const userData = JSON.parse(localStorage.getItem('userData'));
    if (!userData) {
        console.log('Cannot send: not logged in');
        alert('يرجى تسجيل الدخول');
        return;
    }
    
    try {
        const roomId = window.currentRoom.id;
        const messagesRef = realtimeDb.ref(`chats/${roomId}/messages`);
        const newMessageRef = messagesRef.push();
        
        await newMessageRef.set({
            senderId: userData.uid,
            senderName: userData.displayName || 'مستخدم',
            senderPhotoURL: userData.photoURL || null,
            message: messageText,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });
        
        console.log('Message sent successfully');
        
        // Clear input
        if (chatInput) {
            chatInput.value = '';
        }
        
        // Disable send button
        const chatSendBtn = document.getElementById('chatSendBtn');
        if (chatSendBtn) {
            chatSendBtn.disabled = true;
        }
        
    } catch (error) {
        console.error('Error sending message:', error);
        alert('فشل إرسال الرسالة: ' + error.message);
    }
}

/**
 * Add message to UI
 */
function addMessageToUI(message) {
    const chatMessagesContainer = document.getElementById('chatMessages');
    const noMessages = document.getElementById('noMessages');
    
    if (!chatMessagesContainer) {
        console.log('Chat messages container not found');
        return;
    }
    
    // Hide empty state
    if (noMessages) {
        noMessages.style.display = 'none';
    }
    
    // Check if message already exists
    const existingMessage = chatMessagesContainer.querySelector(`[data-id="${message.id}"]`);
    if (existingMessage) return;
    
    // Get current user ID
    const userData = JSON.parse(localStorage.getItem('userData'));
    const isOwnMessage = userData && message.senderId === userData.uid;
    
    // Create message element
    const messageEl = document.createElement('div');
    messageEl.className = `chat-message ${isOwnMessage ? 'own' : ''}`;
    messageEl.dataset.id = message.id;
    
    // Get sender initials
    const initials = message.senderName ? message.senderName.charAt(0) : 'ع';
    
    // Format time
    const time = message.timestamp ? formatMessageTime(message.timestamp) : '';
    
    messageEl.innerHTML = `
        <div class="message-avatar">
            ${message.senderPhotoURL 
                ? `<img src="${message.senderPhotoURL}" alt="${message.senderName}">`
                : `<div class="avatar-placeholder">${initials}</div>`
            }
        </div>
        <div class="message-content">
            ${!isOwnMessage ? `<div class="message-sender">${message.senderName || 'مستخدم'}</div>` : ''}
            <div class="message-bubble">
                <div class="message-text">${escapeHtml(message.message)}</div>
            </div>
            <div class="message-time">${time}</div>
        </div>
    `;
    
    chatMessagesContainer.appendChild(messageEl);
}

/**
 * Scroll chat to bottom
 */
function scrollToBottom() {
    const chatMessagesContainer = document.getElementById('chatMessages');
    if (chatMessagesContainer) {
        chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
    }
}

/**
 * Format message time
 */
function formatMessageTime(timestamp) {
    // Handle both Firebase timestamp and regular timestamp
    const date = new Date(timestamp);
    
    if (isNaN(date.getTime())) {
        return '';
    }
    
    const now = new Date();
    
    // Check if today
    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    }
    
    // Check if yesterday
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
        return 'أمس';
    }
    
    // Otherwise show date
    return date.toLocaleDateString('ar-SA', { 
        day: 'numeric', 
        month: 'short',
        hour: '2-digit', 
        minute: '2-digit'
    });
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Clean up chat listeners
 */
function cleanupChat() {
    if (chatListener) {
        chatListener.off();
        chatListener = null;
    }
    chatInitialized = false;
}

// Export functions
window.initChat = initChat;
window.sendChatMessage = sendChatMessage;
window.cleanupChat = cleanupChat;
