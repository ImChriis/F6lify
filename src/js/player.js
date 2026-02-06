const audio = new Audio();

let queue = [];
let currentIndex = -1;
let isShuffle = false;
let isRepeat = false;

let playPauseBtn;
let skipNextBtn;
let skipPrevBtn;
let shuffleBtn;
let repeatBtn;
let timelineEl;
let currentTimeEl;
let totalTimeEl;
let volumeEl;

function formatTime(seconds) {
	if (!Number.isFinite(seconds)) {
		return '0:00';
	}

	const min = Math.floor(seconds / 60);
	const sec = Math.floor(seconds % 60);
	return `${min}:${sec < 10 ? '0' : ''}${sec}`;
}

function dispatch(name, detail) {
	const event = detail ? new CustomEvent(name, { detail }) : new Event(name);
	document.dispatchEvent(event);
}

function updatePlayPauseIcon(isPlaying) {
	if (!playPauseBtn) {
		return;
	}

	playPauseBtn.classList.toggle('bx-play-circle', !isPlaying);
	playPauseBtn.classList.toggle('bx-pause-circle', isPlaying);
}

function updateTimeline() {
	if (!timelineEl || !currentTimeEl || !totalTimeEl) {
		return;
	}

	const duration = audio.duration;
	const current = audio.currentTime;

	currentTimeEl.textContent = formatTime(current);
	totalTimeEl.textContent = formatTime(duration);

	if (Number.isFinite(duration) && duration > 0) {
		timelineEl.value = Math.round((current / duration) * 100);
	} else {
		timelineEl.value = 0;
	}
}

function pickNextIndex() {
	if (!queue.length) {
		return -1;
	}

	if (isShuffle) {
		if (queue.length === 1) {
			return 0;
		}

		let next = currentIndex;
		let tries = 0;
		while (next === currentIndex && tries < 5) {
			next = Math.floor(Math.random() * queue.length);
			tries += 1;
		}
		return next;
	}

	if (currentIndex < 0) {
		return 0;
	}

	if (currentIndex + 1 >= queue.length) {
		return -1;
	}

	return currentIndex + 1;
}

function pickPrevIndex() {
	if (!queue.length) {
		return -1;
	}

	if (currentIndex <= 0) {
		return -1;
	}

	return currentIndex - 1;
}

function playAt(index) {
	if (index < 0 || index >= queue.length) {
		return;
	}

	currentIndex = index;
	const song = queue[index];

	if (!song?.url) {
		return;
	}

	if (audio.src !== song.url) {
		audio.src = song.url;
	}

	audio.play().catch((error) => {
		console.error('Error playing audio:', error);
	});

	dispatch('player:trackchange', song);
}

function togglePlay() {
	if (audio.paused) {
		if (!audio.src && queue.length) {
			playAt(currentIndex >= 0 ? currentIndex : 0);
			return;
		}

		audio.play().catch((error) => {
			console.error('Error playing audio:', error);
		});
		return;
	}

	audio.pause();
}

function goNext(userInitiated) {
	const nextIndex = pickNextIndex();
	if (nextIndex === -1) {
		if (userInitiated) {
			audio.pause();
		}
		return;
	}

	playAt(nextIndex);
}

function goPrev() {
	if (audio.currentTime > 3) {
		audio.currentTime = 0;
		return;
	}

	const prevIndex = pickPrevIndex();
	if (prevIndex === -1) {
		audio.currentTime = 0;
		return;
	}

	playAt(prevIndex);
}

function bindControls() {
	if (playPauseBtn) {
		playPauseBtn.addEventListener('click', togglePlay);
	}

	if (skipNextBtn) {
		skipNextBtn.addEventListener('click', () => goNext(true));
	}

	if (skipPrevBtn) {
		skipPrevBtn.addEventListener('click', goPrev);
	}

	if (shuffleBtn) {
		shuffleBtn.addEventListener('click', () => {
			isShuffle = !isShuffle;
			shuffleBtn.classList.toggle('is-active', isShuffle);
		});
	}

	if (repeatBtn) {
		repeatBtn.addEventListener('click', () => {
			isRepeat = !isRepeat;
			repeatBtn.classList.toggle('is-active', isRepeat);
		});
	}

	if (timelineEl) {
		timelineEl.addEventListener('input', () => {
			if (!Number.isFinite(audio.duration) || audio.duration === 0) {
				return;
			}

			const nextTime = (Number(timelineEl.value) / 100) * audio.duration;
			audio.currentTime = nextTime;
		});
	}

	if (volumeEl) {
		volumeEl.addEventListener('input', () => {
			const value = Number(volumeEl.value);
			if (Number.isFinite(value)) {
				audio.volume = Math.min(1, Math.max(0, value / 100));
			}
		});
	}
}

export function initPlayer() {
	playPauseBtn = document.getElementById('play-pause');
	skipNextBtn = document.getElementById('skip-next');
	skipPrevBtn = document.getElementById('skip-previous');
	shuffleBtn = document.getElementById('shuffle');
	repeatBtn = document.getElementById('repeat');
	timelineEl = document.querySelector('.controls-timeline input[type="range"]');
	currentTimeEl = document.querySelector('.controls-timeline .current-time');
	totalTimeEl = document.querySelector('.controls-timeline .total-time');
	volumeEl = document.querySelector('.footer-volume input[type="range"]');

	if (volumeEl) {
		const startVolume = Number(volumeEl.value);
		if (Number.isFinite(startVolume)) {
			audio.volume = Math.min(1, Math.max(0, startVolume / 100));
		}
	}

	bindControls();

	audio.addEventListener('play', () => {
		updatePlayPauseIcon(true);
		dispatch('player:play');
	});

	audio.addEventListener('pause', () => {
		updatePlayPauseIcon(false);
		dispatch('player:pause');
	});

	audio.addEventListener('timeupdate', updateTimeline);
	audio.addEventListener('loadedmetadata', updateTimeline);

	audio.addEventListener('ended', () => {
		dispatch('player:pause');
		if (isRepeat && currentIndex >= 0) {
			playAt(currentIndex);
			return;
		}
		goNext(false);
	});
}

export function setQueue(songs) {
	queue = Array.isArray(songs) ? songs : [];
	currentIndex = -1;
}

export function playSong(song, index) {
	let url = '';
	let detail = null;

	if (typeof song === 'string') {
		url = song;
	} else if (song && typeof song === 'object') {
		url = song.url;
		detail = song;
	}

	if (typeof index === 'number' && index >= 0) {
		currentIndex = index;
	} else if (detail && queue.length) {
		const matchIndex = queue.findIndex((item) => item.id === detail.id || item.url === detail.url);
		if (matchIndex !== -1) {
			currentIndex = matchIndex;
		}
	}

	if (!url) {
		return;
	}

	if (audio.src !== url) {
		audio.src = url;
	}

	audio.play().catch((error) => {
		console.error('Error playing audio:', error);
	});

	if (detail) {
		dispatch('player:trackchange', detail);
	}
}