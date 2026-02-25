/**
 * Room Management Module
 * إدارة الغرف
 */

let currentRoom = null;
let roomParticipants = [];
let isRoomCreator = false;
let roomRef = null;
let participantsRef = null;

function initRoomPage() {
    console.log('Initializing room page...');
    
    const userData = JSON.parse(localStorage.getItem('userData'));
    if (!userData) {
        console.log('No user data, redirecting to login');
        window.location.href = 'login.html';
        return;
    }
    
    updateUserUI(userData);
    
    const urlParams = new URLSearchParams(window.location.search);
    let roomId = urlParams.get('room') || urlParams.get('roomId');
    
    if (roomId) {
        console.log('Joining room:', roomId);
        joinRoom(roomId);
    } else {
        console.log('No room ID, showing options');
        showRoomOptions();
    }
    
    setupRoomEventListeners();
}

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

function showRoomOptions() {
    console.log('Show room options');
}

function setupRoomEventListeners() {
    const copyLinkBtn = document.getElementById('copyLinkBtn');
    if (copyLinkBtn) {
        copyLinkBtn.addEventListener('click', copyRoomLink);
    }
    
    const logoutItem = document.getElementById('logoutItem');
    if (logoutItem) {
        logoutItem.addEventListener('click', () => signOut());
    }
    
    const createRoomForm = document.getElementById('createRoomForm');
    if (createRoomForm) {
        createRoomForm.addEventListener('submit', handleCreateRoom);
    }
    
    const joinRoomForm = document.getElementById('joinRoomForm');
    if (joinRoomForm) {
        joinRoomForm.addEventListener('submit', handleJoinRoom);
    }
}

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
        
        await db.collection('users').doc(userData.uid).update({
            roomsCreated: firebase.firestore.FieldValue.increment(1)
        });
        
        window.location.href = `room.html?room=${roomDoc.id}`;
        
    } catch (error) {
        console.error('Error creating room:', error);
        alert('حدث خطأ أثناء إنشاء الغرفة');
    }
}

async function handleJoinRoom(event) {
    event.preventDefault();
    
    const joinLink = document.getElementById('joinRoomLink').value;
    const roomId = joinLink.split('room=')[1] || joinLink.split('roomId=')[1];
    
    if (roomId) {
        window.location.href = `room.html?room=${roomId}`;
    } else {
        alert('رابط غير صالح');
    }
}

async function joinRoom(roomId) {
    const userData = JSON.parse(localStorage.getItem('userData'));
    if (!userData) {
        window.location.href = 'login.html';
        return;
    }
    
    console.log('Joining room:', roomId);
    
    try {
        const roomDoc = await db.collection('rooms').doc(roomId).get();
        
        if (!roomDoc.exists) {
            alert('الغرفة غير موجودة');
            showRoomOptions();
            return;
        }
        
        const roomData = roomDoc.data();
        currentRoom = { id: roomDoc.id, ...roomData };
        
        console.log('Room data:', roomData);
        
        updateRoomUI(roomData);
        
        isRoomCreator = roomData.creatorId === userData.uid;
        
        window.currentRoom = currentRoom;
        window.isRoomCreator = isRoomCreator;
        
        // Always show video URL section for everyone
        showVideoUrlSection();
        
        if (isRoomCreator) {
            showCreatorControls();
        }
        
        await addParticipantToRoom(roomId, userData);
        
        await db.collection('users').doc(userData.uid).update({
            roomsJoined: firebase.firestore.FieldValue.increment(1)
        });
        
        setupRoomListeners(roomId);
        setupRealtimeSync(roomId);
        
        console.log('Room joined successfully, firing roomJoined event');
        
        // Initialize chat after room is joined
        setTimeout(() => {
            if (typeof initChat === 'function') {
                console.log('Calling initChat...');
                initChat();
            } else {
                console.log('initChat function not found');
            }
        }, 500);
        
    } catch (error) {
        console.error('Error joining room:', error);
        alert('حدث خطأ أثناء الانضمام للغرفة: ' + error.message);
    }
}

// Show video URL section for everyone
function showVideoUrlSection() {
    const videoUrlSection = document.getElementById('videoUrlSection');
    if (videoUrlSection) {
        videoUrlSection.style.display = 'flex';
    }
}

async function addParticipantToRoom(roomId, userData) {
    try {
        const roomRef = db.collection('rooms').doc(roomId);
        await roomRef.update({
            participants: firebase.firestore.FieldValue.arrayUnion(userData.uid)
        });
        
        await roomRef.collection('participants').doc(userData.uid).set({
            uid: userData.uid,
            displayName: userData.displayName,
            photoURL: userData.photoURL,
            joinedAt: firebase.firestore.FieldValue.serverTimestamp(),
            isOnline: true
        });
        
        console.log('Participant added:', userData.uid);
        
    } catch (error) {
        console.error('Error adding participant:', error);
    }
}

async function removeParticipantFromRoom(roomId, userId) {
    try {
        const roomRef = db.collection('rooms').doc(roomId);
        await roomRef.update({
            participants: firebase.firestore.FieldValue.arrayRemove(userId)
        });
        await roomRef.collection('participants').doc(userId).delete();
    } catch (error) {
        console.error('Error removing participant:', error);
    }
}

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
        if (typeof loadVideo === 'function') {
            loadVideo(roomData.videoUrl);
        }
    }
}

function showCreatorControls() {
    const creatorControls = document.getElementById('creatorControls');
    if (creatorControls) creatorControls.style.display = 'flex';
}

function setupRoomListeners(roomId) {
    console.log('Setting up room listeners for:', roomId);
    
    const participantsRef = db.collection('rooms').doc(roomId).collection('participants');
    
    participantsRef.onSnapshot((snapshot) => {
        console.log('Participants updated:', snapshot.size);
        roomParticipants = [];
        snapshot.forEach((doc) => {
            roomParticipants.push({ id: doc.id, ...doc.data() });
        });
        updateParticipantsUI();
    });
    
    const roomRef = db.collection('rooms').doc(roomId);
    
    roomRef.onSnapshot((doc) => {
        if (doc.exists) {
            const roomData = doc.data();
            currentRoom = { id: doc.id, ...roomData };
            updateRoomUI(roomData);
        }
    });
}

function updateParticipantsUI() {
    const participantsList = document.getElementById('participantsList');
    const participantCount = document.getElementById('participantCount');
    const noParticipants = document.getElementById('noParticipants');
    
    console.log('Updating participants UI, count:', roomParticipants.length);
    
    if (!participantsList) return;
    
    if (participantCount) {
        participantCount.textContent = roomParticipants.length;
    }
    
    if (roomParticipants.length === 0) {
        if (noParticipants) noParticipants.style.display = 'flex';
        return;
    }
    
    if (noParticipants) noParticipants.style.display = 'none';
    
    participantsList.querySelectorAll('.participant-item').forEach(item => item.remove());
    
    roomParticipants.forEach((participant) => {
        const participantEl = createParticipantElement(participant);
        participantsList.appendChild(participantEl);
    });
}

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
    `;
    
    return div;
}

function copyRoomLink() {
    let roomId = currentRoom?.id;
    
    if (!roomId) {
        const urlParams = new URLSearchParams(window.location.search);
        roomId = urlParams.get('room') || urlParams.get('roomId');
    }
    
    if (!roomId) {
        alert('لم يتم العثور على معرف الغرفة');
        return;
    }
    
    // Use the current page origin
    const origin = window.location.origin;
    const roomLink = `${origin}/watch-together/room.html?room=${roomId}`;
    
    console.log('Copying room link:', roomLink);
    
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(roomLink).then(() => {
            const copyLinkBtn = document.getElementById('copyLinkBtn');
            if (copyLinkBtn) {
                const span = copyLinkBtn.querySelector('span');
                if (span) span.textContent = 'تم النسخ';
                setTimeout(() => {
                    if (span) span.textContent = 'نسخ الرابط';
                }, 2000);
            }
        }).catch(err => {
            console.error('Failed to copy:', err);
            prompt('رابط الغرفة:', roomLink);
        });
    } else {
        prompt('رابط الغرفة:', roomLink);
    }
}

function setupRealtimeSync(roomId) {
    console.log('Setting up realtime sync for room:', roomId);
    
    roomRef = realtimeDb.ref(`rooms/${roomId}`);
    
    roomRef.child('video').on('value', (snapshot) => {
        const videoState = snapshot.val();
        console.log('Video state updated:', videoState);
        if (videoState && typeof syncVideoState === 'function') {
            syncVideoState(videoState);
        }
    });
}

async function updateVideoState(state) {
    if (!isRoomCreator || !currentRoom || !roomRef) return;
    
    try {
        await roomRef.child('video').update(state);
    } catch (error) {
        console.error('Error updating video state:', error);
    }
}

async function leaveRoom() {
    const userData = JSON.parse(localStorage.getItem('userData'));
    if (!userData || !currentRoom) return;
    
    try {
        await removeParticipantFromRoom(currentRoom.id, userData.uid);
        
        if (isRoomCreator) {
            if (roomParticipants.length > 1) {
                const newCreator = roomParticipants.find(p => p.uid !== userData.uid);
                if (newCreator) {
                    await db.collection('rooms').doc(currentRoom.id).update({
                        creatorId: newCreator.uid,
                        creatorName: newCreator.displayName
                    });
                }
            } else {
                await db.collection('rooms').doc(currentRoom.id).delete();
            }
        }
        
        window.location.href = 'index.html';
        
    } catch (error) {
        console.error('Error leaving room:', error);
    }
}

// Export functions to window
window.joinRoom = joinRoom;
window.kickUser = async function(userId) {};
window.leaveRoom = leaveRoom;
window.updateVideoState = updateVideoState;
window.initRoomPage = initRoomPage;
