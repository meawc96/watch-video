/**
 * ========================================
 * Room Management Module
 * إدارة الغرف
 * ========================================
 */

// Room state
let currentRoom = null;
let roomParticipants = [];
let isRoomCreator = false;

// Room reference in Realtime Database
let roomRef = null;
let participantsRef = null;

/**
 * Initialize room page
 */
function initRoomPage() {
    // Check authentication
    const userData = JSON.parse(localStorage.getItem('userData'));
    if (!userData) {
        window.location.href = 'login.html';
        return;
    }
    
    // Update UI with user data
    updateUserUI(userData);
    
    // Get room ID from URL - support both 'room' and 'roomId' parameters
    const urlParams = new URLSearchParams(window.location.search);
    let roomId = urlParams.get('room');
    
    // Also check for roomId parameter (used in index.html and profile.html)
    if (!roomId) {
        roomId = urlParams.get('roomId');
    }
    
    if (roomId) {
        // Join existing room
        joinRoom(roomId);
    } else {
        // Show create/join room options
        showRoomOptions();
    }
    
    // Set up event listeners
    setupRoomEventListeners();
}

/**
 * Update user UI
 */
function updateUserUI(userData) {
    const userAvatar = document.getElementById('userAvatar');
    const userAvatarPlaceholder = document.getElementById('userAvatarPlaceholder');
    const userName = document.getElementById('userName');
    
    if (userData) {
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

/**
 * Show room options (create or join)
 */
function showRoomOptions() {
    // Show modal or buttons to create/join room
    console.log('Show room options');
}

/**
 * Setup room event listeners
 */
function setupRoomEventListeners() {
    // Copy link button
    const copyLinkBtn = document.getElementById('copyLinkBtn');
    if (copyLinkBtn) {
        copyLinkBtn.addEventListener('click', copyRoomLink);
    }
    
    // Logout
    const logoutItem = document.getElementById('logoutItem');
    if (logoutItem) {
        logoutItem.addEventListener('click', () => {
            signOut();
        });
    }
    
    // Create room form
    const createRoomForm = document.getElementById('createRoomForm');
    if (createRoomForm) {
        createRoomForm.addEventListener('submit', handleCreateRoom);
    }
    
    // Join room form
    const joinRoomForm = document.getElementById('joinRoomForm');
    if (joinRoomForm) {
        joinRoomForm.addEventListener('submit', handleJoinRoom);
    }
}

/**
 * Create a new room
 */
async function handleCreateRoom(event) {
    event.preventDefault();
    
    const userData = JSON.parse(localStorage.getItem('userData'));
    if (!userData) {
        window.location.href = 'login.html';
        return;
    }
    
    const roomName = document.getElementById('newRoomName').value;
    const roomType = document.getElementById('newRoomType').value;
    const videoUrl = document.getElementById('newRoomVideoUrl').value;
    
    try {
        // Create room in Firestore
        const roomData = {
            name: roomName,
            type: roomType,
            videoUrl: videoUrl || null,
            videoCurrentTime: 0,
            videoPlaying: false,
            creatorId: userData.uid,
            creatorName: userData.displayName,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            participants: [userData.uid],
            maxParticipants: 50
        };
        
        const roomDoc = await db.collection('rooms').add(roomData);
        
        // Update user's rooms created count
        await db.collection('users').doc(userData.uid).update({
            roomsCreated: firebase.firestore.FieldValue.increment(1)
        });
        
        console.log('Room created:', roomDoc.id);
        
        // Join the room
        window.location.href = `room.html?room=${roomDoc.id}`;
        
    } catch (error) {
        console.error('Error creating room:', error);
        showError('حدث خطأ أثناء إنشاء الغرفة');
    }
}

/**
 * Join an existing room
 */
async function joinRoom(roomId) {
    const userData = JSON.parse(localStorage.getItem('userData'));
    if (!userData) {
        window.location.href = 'login.html';
        return;
    }
    
    try {
        // Get room data from Firestore
        const roomDoc = await db.collection('rooms').doc(roomId).get();
        
        if (!roomDoc.exists) {
            showError('الغرفة غير موجودة');
            showRoomOptions();
            return;
        }
        
        const roomData = roomDoc.data();
        currentRoom = { id: roomDoc.id, ...roomData };
        
        // Check if room is private and user has invite
        // For now, allow anyone to join
        
        // Update room UI
        updateRoomUI(roomData);
        
        // Check if user is creator
        isRoomCreator = roomData.creatorId === userData.uid;
        
        // Make currentRoom and isRoomCreator accessible globally
        window.currentRoom = currentRoom;
        window.isRoomCreator = isRoomCreator;
        
        if (isRoomCreator) {
            showCreatorControls();
        }
        
        // Add participant to room
        await addParticipantToRoom(roomId, userData);
        
        // Update user's rooms joined count
        await db.collection('users').doc(userData.uid).update({
            roomsJoined: firebase.firestore.FieldValue.increment(1)
        });
        
        // Set up real-time listeners
        setupRoomListeners(roomId);
        
        // Set up Realtime Database for video sync
        setupRealtimeSync(roomId);
        
        // Emit room joined event for chat initialization
        window.dispatchEvent(new Event('roomJoined'));
        
    } catch (error) {
        console.error('Error joining room:', error);
        showError('حدث خطأ أثناء الانضمام للغرفة');
    }
}

/**
 * Add participant to room
 */
async function addParticipantToRoom(roomId, userData) {
    try {
        // Add to Firestore
        const roomRef = db.collection('rooms').doc(roomId);
        await roomRef.update({
            participants: firebase.firestore.FieldValue.arrayUnion(userData.uid)
        });
        
        // Add to participants subcollection
        await roomRef.collection('participants').doc(userData.uid).set({
            uid: userData.uid,
            displayName: userData.displayName,
            photoURL: userData.photoURL,
            joinedAt: firebase.firestore.FieldValue.serverTimestamp(),
            isOnline: true
        });
        
    } catch (error) {
        console.error('Error adding participant:', error);
    }
}

/**
 * Remove participant from room
 */
async function removeParticipantFromRoom(roomId, userId) {
    try {
        const roomRef = db.collection('rooms').doc(roomId);
        
        // Remove from participants array
        await roomRef.update({
            participants: firebase.firestore.FieldValue.arrayRemove(userId)
        });
        
        // Remove from participants subcollection
        await roomRef.collection('participants').doc(userId).delete();
        
    } catch (error) {
        console.error('Error removing participant:', error);
    }
}

/**
 * Update room UI
 */
function updateRoomUI(roomData) {
    const roomName = document.getElementById('roomName');
    const roomType = document.getElementById('roomType');
    
    if (roomName) roomName.textContent = roomData.name;
    
    if (roomType) {
        if (roomData.type === 'private') {
            roomType.textContent = 'خاص';
            roomType.classList.remove('public');
            roomType.classList.add('private');
        } else {
            roomType.textContent = 'عام';
            roomType.classList.remove('private');
            roomType.classList.add('public');
        }
    }
    
    // Load video if exists
    if (roomData.videoUrl) {
        const videoUrlInput = document.getElementById('videoUrlInput');
        if (videoUrlInput) {
            videoUrlInput.value = roomData.videoUrl;
        }
        loadVideo(roomData.videoUrl);
    }
}

/**
 * Show creator controls
 */
function showCreatorControls() {
    const creatorControls = document.getElementById('creatorControls');
    const videoUrlSection = document.getElementById('videoUrlSection');
    
    // Always show video URL section for everyone
    if (videoUrlSection) videoUrlSection.style.display = 'flex';
    
    // Show creator controls only for creator
    if (creatorControls) creatorControls.style.display = 'flex';
}

/**
 * Setup room listeners
 */
function setupRoomListeners(roomId) {
    // Listen to participants changes
    const participantsRef = db.collection('rooms').doc(roomId).collection('participants');
    
    participantsRef.onSnapshot((snapshot) => {
        roomParticipants = [];
        snapshot.forEach((doc) => {
            roomParticipants.push({ id: doc.id, ...doc.data() });
        });
        updateParticipantsUI();
    });
    
    // Listen to room changes
    const roomRef = db.collection('rooms').doc(roomId);
    
    roomRef.onSnapshot((doc) => {
        if (doc.exists) {
            const roomData = doc.data();
            currentRoom = { id: doc.id, ...roomData };
            updateRoomUI(roomData);
        }
    });
}

/**
 * Update participants UI
 */
function updateParticipantsUI() {
    const participantsList = document.getElementById('participantsList');
    const participantCount = document.getElementById('participantCount');
    const noParticipants = document.getElementById('noParticipants');
    
    if (!participantsList) return;
    
    if (participantCount) {
        participantCount.textContent = roomParticipants.length;
    }
    
    if (roomParticipants.length === 0) {
        if (noParticipants) noParticipants.style.display = 'flex';
        return;
    }
    
    if (noParticipants) noParticipants.style.display = 'none';
    
    // Clear existing participants
    participantsList.querySelectorAll('.participant-item').forEach(item => item.remove());
    
    // Add participants
    roomParticipants.forEach((participant) => {
        const participantEl = createParticipantElement(participant);
        participantsList.appendChild(participantEl);
    });
}

/**
 * Create participant element
 */
function createParticipantElement(participant) {
    const div = document.createElement('div');
    div.className = 'participant-item';
    div.dataset.uid = participant.uid;
    
    const initials = participant.displayName ? participant.displayName.charAt(0) : 'ع';
    
    div.innerHTML = `
        <div class="participant-avatar">
            ${participant.photoURL 
                ? `<img src="${participant.photoURL}" alt="${participant.displayName}">`
                : `<div class="avatar-placeholder">${initials}</div>`
            }
            <div class="participant-status ${participant.isOnline ? 'online' : 'offline'}"></div>
        </div>
        <div class="participant-info">
            <div class="participant-name">${participant.displayName || 'مستخدم'}</div>
            <div class="participant-role">${participant.uid === currentRoom?.creatorId ? 'منشئ' : 'مشارك'}</div>
        </div>
        ${isRoomCreator && participant.uid !== currentRoom?.creatorId ? `
        <div class="participant-actions">
            <button class="participant-action-btn" onclick="kickUser('${participant.uid}')" title="طرد">
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                </svg>
            </button>
        </div>
        ` : ''}
    `;
    
    return div;
}

/**
 * Kick user from room
 */
async function kickUser(userId) {
    if (!isRoomCreator || !currentRoom) return;
    
    const userData = JSON.parse(localStorage.getItem('userData'));
    
    // Can't kick yourself
    if (userId === userData.uid) {
        showError('لا يمكنك طرد نفسك');
        return;
    }
    
    try {
        await removeParticipantFromRoom(currentRoom.id, userId);
        console.log('User kicked:', userId);
    } catch (error) {
        console.error('Error kicking user:', error);
        showError('حدث خطأ أثناء طرد المستخدم');
    }
}

/**
 * Copy room link
 */
function copyRoomLink() {
    let roomId = currentRoom?.id;
    
    // If currentRoom is not set yet, try to get from URL
    if (!roomId) {
        const urlParams = new URLSearchParams(window.location.search);
        roomId = urlParams.get('room') || urlParams.get('roomId');
    }
    
    if (!roomId) {
        showError('لم يتم العثور على معرف الغرفة');
        return;
    }
    
    const roomLink = `${window.location.origin}/watch-together/room.html?room=${roomId}`;
    
    // Try clipboard API
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(roomLink).then(() => {
            showCopySuccess();
        }).catch((err) => {
            console.error('Failed to copy:', err);
            // Fallback: show the link in an alert
            prompt('رابط الغرفة:', roomLink);
        });
    } else {
        // Fallback for older browsers
        prompt('رابط الغرفة:', roomLink);
    }
}

/**
 * Show copy success
 */
function showCopySuccess() {
    const copyLinkBtn = document.getElementById('copyLinkBtn');
    if (copyLinkBtn) {
        const span = copyLinkBtn.querySelector('span');
        if (span) {
            span.textContent = 'تم النسخ';
        }
        copyLinkBtn.classList.add('copied');
        
        setTimeout(() => {
            copyLinkBtn.classList.remove('copied');
            if (span) {
                span.textContent = 'نسخ الرابط';
            }
        }, 2000);
    }
}

/**
 * Setup realtime database for video sync
 */
function setupRealtimeSync(roomId) {
    // Room sync reference
    roomRef = realtimeDb.ref(`rooms/${roomId}`);
    
    // Listen for video state changes
    roomRef.child('video').on('value', (snapshot) => {
        const videoState = snapshot.val();
        if (videoState) {
            // Update video player
            if (typeof syncVideoState === 'function') {
                syncVideoState(videoState);
            }
        }
    });
    
    // Listen for participant changes
    participantsRef = roomRef.child('participants');
    
    participantsRef.on('value', (snapshot) => {
        const participants = snapshot.val();
        if (participants) {
            // Update online participants count
            const onlineCount = Object.values(participants).filter(p => p.online).length;
            // Update UI if needed
        }
    });
}

/**
 * Update video state (called by creator)
 */
async function updateVideoState(state) {
    if (!isRoomCreator || !currentRoom || !roomRef) return;
    
    try {
        await roomRef.child('video').update(state);
    } catch (error) {
        console.error('Error updating video state:', error);
    }
}

/**
 * Leave room
 */
async function leaveRoom() {
    const userData = JSON.parse(localStorage.getItem('userData'));
    if (!userData || !currentRoom) return;
    
    try {
        await removeParticipantFromRoom(currentRoom.id, userData.uid);
        
        // If creator is leaving, delete room or assign new creator
        if (isRoomCreator) {
            // Check if there are other participants
            if (roomParticipants.length > 1) {
                // Assign new creator
                const newCreator = roomParticipants.find(p => p.uid !== userData.uid);
                if (newCreator) {
                    await db.collection('rooms').doc(currentRoom.id).update({
                        creatorId: newCreator.uid,
                        creatorName: newCreator.displayName
                    });
                }
            } else {
                // Delete room if no participants left
                await db.collection('rooms').doc(currentRoom.id).delete();
            }
        }
        
        window.location.href = 'index.html';
        
    } catch (error) {
        console.error('Error leaving room:', error);
    }
}

// Export functions
window.joinRoom = joinRoom;
window.kickUser = kickUser;
window.leaveRoom = leaveRoom;
window.updateVideoState = updateVideoState;
