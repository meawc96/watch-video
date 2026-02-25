/**
 * Video Player Module - YouTube IFrame API
 * مشغل الفيديو - يوتيوب
 */

let youtubePlayer = null;
let isYouTubePlayerReady = false;
let isYouTubeAPILoaded = false;
let isPlayerReady = false;

function onYouTubeIframeAPIReady() {
    console.log('YouTube IFrame API ready');
    isYouTubeAPILoaded = true;
    if (window.pendingYouTubeVideoId) {
        loadYouTubePlayer(window.pendingYouTubeVideoId);
        window.pendingYouTubeVideoId = null;
    }
}

function initVideoPlayer() {
    console.log('Initializing video player');
    setupVideoControls();
}

function setupVideoControls() {
    const playPauseBtn = document.getElementById('playPauseBtn');
    if (playPauseBtn) playPauseBtn.addEventListener('click', togglePlayPause);
    
    const skipBackBtn = document.getElementById('skipBackBtn');
    if (skipBackBtn) skipBackBtn.addEventListener('click', () => skip(-10));
    
    const skipForwardBtn = document.getElementById('skipForwardBtn');
    if (skipForwardBtn) skipForwardBtn.addEventListener('click', () => skip(10));
    
    const volumeBtn = document.getElementById('volumeBtn');
    if (volumeBtn) volumeBtn.addEventListener('click', toggleMute);
    
    const volumeSlider = document.getElementById('volumeSlider');
    if (volumeSlider) volumeSlider.addEventListener('input', (e) => setVolume(e.target.value / 100));
    
    const videoProgress = document.getElementById('videoProgress');
    if (videoProgress) videoProgress.addEventListener('click', (e) => seekToProgress(e));
    
    const fullscreenBtn = document.getElementById('fullscreenBtn');
    if (fullscreenBtn) fullscreenBtn.addEventListener('click', toggleFullscreen);
    
    const loadVideoBtn = document.getElementById('loadVideoBtn');
    if (loadVideoBtn) loadVideoBtn.addEventListener('click', handleLoadVideo);
    
    const videoUrlInput = document.getElementById('videoUrlInput');
    if (videoUrlInput) videoUrlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleLoadVideo();
    });
}

function loadVideo(url) {
    console.log('Loading video:', url);
    if (!url) return;
    
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
        loadYouTubeVideo(url);
        return;
    }
    alert('يرجى إدخال رابط YouTube صالح');
}

function extractYouTubeVideoId(url) {
    let videoId = '';
    if (url.includes('youtu.be/')) {
        videoId = url.split('youtu.be/')[1].split('?')[0];
    } else if (url.includes('youtube.com/watch')) {
        const urlParams = new URLSearchParams(url.split('?')[1]);
        videoId = urlParams.get('v');
    } else if (url.includes('youtube.com/embed/')) {
        videoId = url.split('youtube.com/embed/')[1].split('?')[0];
    }
    return videoId;
}

function loadYouTubeVideo(url) {
    console.log('Loading YouTube video:', url);
    const videoId = extractYouTubeVideoId(url);
    if (!videoId) {
        alert('رابط YouTube غير صالح');
        return;
    }
    
    if (!isYouTubeAPILoaded) {
        console.log('YouTube API not ready, waiting...');
        window.pendingYouTubeVideoId = videoId;
        setTimeout(() => {
            if (!isYouTubeAPILoaded) alert('جاري تحميل مشغل YouTube...');
        }, 2000);
        return;
    }
    
    loadYouTubePlayer(videoId);
}

function loadYouTubePlayer(videoId) {
    console.log('Creating YouTube player for:', videoId);
    
    const videoContainer = document.getElementById('videoContainer');
    const videoPlayerEl = document.getElementById('video-player');
    const videoPlaceholder = document.getElementById('videoPlaceholder');
    
    // Hide Video.js player
    if (videoPlayerEl) {
        videoPlayerEl.style.display = 'none';
    }
    
    // Clear and prepare placeholder for YouTube - IMPORTANT: keep it visible!
    if (videoPlaceholder) {
        videoPlaceholder.innerHTML = '';
        videoPlaceholder.style.background = '#000';
        // DON'T hide the placeholder - the YouTube iframe will be inside it
    }
    
    // Create player container
    const playerDiv = document.createElement('div');
    playerDiv.id = 'youtube-player-container';
    playerDiv.style.width = '100%';
    playerDiv.style.height = '100%';
    playerDiv.style.position = 'absolute';
    playerDiv.style.top = '0';
    playerDiv.style.left = '0';
    
    // Add to video container (NOT inside placeholder)
    if (videoContainer) {
        videoContainer.appendChild(playerDiv);
    }
    
    // Destroy existing player
    if (youtubePlayer) {
        try { youtubePlayer.destroy(); } catch(e) {}
        youtubePlayer = null;
    }
    
    try {
        youtubePlayer = new YT.Player('youtube-player-container', {
            videoId: videoId,
            width: '100%',
            height: '100%',
            playerVars: {
                autoplay: 1,
                controls: 1,
                disablekb: 0,
                fs: 1,
                modestbranding: 0,
                rel: 0,
                showinfo: 0,
                iv_load_policy: 3,
                enablejsapi: 1,
                origin: '*'
            },
            events: {
                onReady: (event) => {
                    console.log('YouTube player ready');
                    isYouTubePlayerReady = true;
                    isPlayerReady = true;
                    showVideoControls();
                },
                onStateChange: handleYouTubeStateChange,
                onError: handleYouTubeError
            }
        });
        window.currentVideoType = 'youtube';
    } catch (e) {
        console.error('Error creating YouTube player:', e);
        alert('فشل في إنشاء المشغل');
    }
}

function handleYouTubeStateChange(event) {
    const state = event.data;
    console.log('Player state:', state);
    
    switch (state) {
        case YT.PlayerState.PLAYING:
            updatePlayPauseButton(true);
            break;
        case YT.PlayerState.PAUSED:
            updatePlayPauseButton(false);
            break;
        case YT.PlayerState.ENDED:
            updatePlayPauseButton(false);
            break;
    }
}

function handleYouTubeError(errorCode) {
    console.error('YouTube error:', errorCode);
    alert('خطأ في تحميل الفيديو');
}

function handleLoadVideo() {
    console.log('Handle load video clicked');
    const videoUrlInput = document.getElementById('videoUrlInput');
    const url = videoUrlInput ? videoUrlInput.value.trim() : '';
    
    if (!url) {
        alert('الرجاء إدخال رابط الفيديو');
        return;
    }
    
    loadVideo(url);
}

function togglePlayPause() {
    if (!youtubePlayer || !isYouTubePlayerReady) return;
    
    if (youtubePlayer.getPlayerState() === YT.PlayerState.PLAYING) {
        youtubePlayer.pauseVideo();
    } else {
        youtubePlayer.playVideo();
    }
}

function skip(seconds) {
    if (!youtubePlayer || !isYouTubePlayerReady) return;
    const currentTime = youtubePlayer.getCurrentTime();
    const duration = youtubePlayer.getDuration();
    const newTime = Math.max(0, Math.min(currentTime + seconds, duration));
    youtubePlayer.seekTo(newTime, true);
}

function seekToProgress(event) {
    if (!youtubePlayer || !isYouTubePlayerReady) return;
    const progressBar = event.currentTarget;
    const rect = progressBar.getBoundingClientRect();
    const percent = (event.clientX - rect.left) / rect.width;
    const duration = youtubePlayer.getDuration();
    youtubePlayer.seekTo(percent * duration, true);
}

function toggleMute() {
    if (!youtubePlayer || !isYouTubePlayerReady) return;
    youtubePlayer.setMuted(!youtubePlayer.isMuted());
}

function setVolume(value) {
    if (!youtubePlayer || !isYouTubePlayerReady) return;
    youtubePlayer.setVolume(value * 100);
}

function toggleFullscreen() {
    const videoContainer = document.getElementById('videoContainer');
    if (!videoContainer) return;
    
    if (document.fullscreenElement) {
        document.exitFullscreen();
    } else {
        videoContainer.requestFullscreen();
    }
}

function updatePlayPauseButton(isPlaying) {
    const playPauseBtn = document.getElementById('playPauseBtn');
    if (!playPauseBtn) return;
    
    const playIcon = playPauseBtn.querySelector('.play-icon');
    const pauseIcon = playPauseBtn.querySelector('.pause-icon');
    
    if (isPlaying) {
        if (playIcon) playIcon.style.display = 'none';
        if (pauseIcon) pauseIcon.style.display = 'block';
    } else {
        if (playIcon) playIcon.style.display = 'block';
        if (pauseIcon) pauseIcon.style.display = 'none';
    }
}

function formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

function showVideoControls() {
    const videoControls = document.getElementById('videoControls');
    if (videoControls) videoControls.style.display = 'flex';
}

function syncVideoState(state) {
    if (!youtubePlayer || !isYouTubePlayerReady || !state) return;
    
    if (state.videoCurrentTime !== undefined) {
        const currentTime = youtubePlayer.getCurrentTime() || 0;
        const diff = Math.abs(currentTime - state.videoCurrentTime);
        if (diff > 2) {
            youtubePlayer.seekTo(state.videoCurrentTime, true);
        }
    }
    
    if (state.videoPlaying !== undefined) {
        const isPlaying = youtubePlayer.getPlayerState() === YT.PlayerState.PLAYING;
        if (state.videoPlaying && !isPlaying) youtubePlayer.playVideo();
        else if (!state.videoPlaying && isPlaying) youtubePlayer.pauseVideo();
    }
}

window.loadVideo = loadVideo;
window.syncVideoState = syncVideoState;
window.onYouTubeIframeAPIReady = onYouTubeIframeAPIReady;
window.initVideoPlayer = initVideoPlayer;
