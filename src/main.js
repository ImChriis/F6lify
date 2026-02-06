import { searchDeezer } from "./js/api.js";
import { initPlayer, playSong, setQueue } from "./js/player.js";

function formatTime(seconds){
  const min = Math.floor(seconds / 60);
  const sec = Math.floor(seconds % 60);
  return `${min}:${sec < 10 ? '0' : ''}${sec}`;
}

async function showTrending() {
  const songs = await searchDeezer('top 100');
  renderSongs(songs);
}

function bindPlayerUi() {
  const img = document.getElementById('details-img');
  const info = document.getElementById('details-info');
  const songImg = document.getElementById('song-img');

  document.addEventListener('player:play', () => {
    img.classList.add('is-playing');
  });

  document.addEventListener('player:pause', () => {
    img.classList.remove('is-playing');
  });

  document.addEventListener('player:trackchange', (event) => {
    const song = event.detail;
    if (!song) {
      return;
    }

    img.innerHTML = `<img src="${song.cover}" alt="${song.title}">`;
    info.innerHTML = `<span>${song.title}</span><span>${song.artist}</span><span>${song.album}</span>`;
    songImg.innerHTML = `<img src="${song.cover}" alt="${song.title}">`;
  });
}

function renderSongs(songs) {
  const table = document.getElementById('data');
  setQueue(songs);

 table.innerHTML = songs.map((song, index) => `
    <tr class="song-row" id="song-${index}">
      <td class="index-col">${index + 1}</td>
      <td class="title-cell">
        <img src="${song.cover}" alt="${song.title}" class="mini-cover">
      </td>
      <td>${song.title}</td>
      <td>${song.artist}</td>
      <td>${song.album}</td>
      <td>${formatTime(song.duration)}</td>
    </tr>
  `).join('');

  songs.forEach((song, index) => {
    const row = document.getElementById(`song-${index}`);
    row.addEventListener('click', () => {
      playSong(song, index);
    });
  })
}

document.addEventListener('DOMContentLoaded', () => {
  initPlayer();
  bindPlayerUi();
  showTrending();
});