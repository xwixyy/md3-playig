const audio = document.querySelector('#audio');
const $ = id => document.getElementById(id);
let tracks = [];
let index = 0;
let dragging = false;

const formatTime = value => {
  if (!Number.isFinite(value)) return '0:00';
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
};

function filenameFromUrl(url) {
  try {
    const pathname = new URL(url).pathname;
    const filename = decodeURIComponent(pathname.split('/').filter(Boolean).pop() || 'Unknown track');
    return filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Unknown track';
  } catch {
    return 'Unknown track';
  }
}

function render() {
  const title = filenameFromUrl(tracks[index]);
  $('title').textContent = title;
  $('artist').textContent = 'Now playing';
  $('cover').src = '/covers/default.svg';
  $('count').textContent = `${tracks.length} ${tracks.length === 1 ? 'трек' : tracks.length < 5 ? 'трека' : 'треков'}`;
  $('play').textContent = audio.paused ? '▶' : 'Ⅱ';

  document.querySelectorAll('.item').forEach((item, itemIndex) => {
    item.classList.toggle('active', itemIndex === index);
  });
}

function loadTrack(nextIndex, autoplay = false) {
  if (!tracks.length) return;
  index = (nextIndex + tracks.length) % tracks.length;
  audio.src = tracks[index];
  render();
  if (autoplay) audio.play().catch(() => {
    $('status').textContent = 'Нажмите Play для запуска воспроизведения';
  });
}

function renderPlaylist() {
  const container = $('playlist');
  container.replaceChildren();

  tracks.forEach((url, itemIndex) => {
    const button = document.createElement('button');
    button.className = 'item';
    button.type = 'button';

    const label = document.createElement('span');
    label.textContent = filenameFromUrl(url);

    button.append(label);
    button.addEventListener('click', () => loadTrack(itemIndex, true));
    container.append(button);
  });
}

async function init() {
  try {
    const response = await fetch('/tracks.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('tracks.json not found');

    const data = await response.json();
    if (!data || !Array.isArray(data.tracks)) throw new Error('Invalid tracks.json');

    tracks = data.tracks.filter(url => typeof url === 'string' && /^https?:\/\//i.test(url.trim()));

    if (!tracks.length) {
      $('title').textContent = 'Нет треков';
      $('artist').textContent = 'Добавьте ссылки в tracks.json';
      $('count').textContent = '0 треков';
      $('status').textContent = 'Плейлист пуст';
      return;
    }

    renderPlaylist();
    loadTrack(0);
    $('status').textContent = 'Готово к воспроизведению';
  } catch {
    $('title').textContent = 'Ошибка плейлиста';
    $('artist').textContent = 'Проверьте tracks.json';
    $('count').textContent = 'Ошибка';
    $('status').textContent = 'Не удалось загрузить список треков';
  }
}

$('play').addEventListener('click', () => {
  if (!audio.src) {
    if (tracks.length) loadTrack(0);
    else return;
  }
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
});

$('prev').addEventListener('click', () => loadTrack(index - 1, true));
$('next').addEventListener('click', () => loadTrack(index + 1, true));
$('list').addEventListener('click', () => {
  $('playlist').hidden = !$('playlist').hidden;
});

audio.addEventListener('play', render);
audio.addEventListener('pause', render);
audio.addEventListener('ended', () => loadTrack(index + 1, true));
audio.addEventListener('loadedmetadata', () => {
  $('duration').textContent = formatTime(audio.duration);
});
audio.addEventListener('timeupdate', () => {
  if (!dragging) {
    $('seek').value = audio.duration ? (audio.currentTime / audio.duration) * 1000 : 0;
  }
  $('current').textContent = formatTime(audio.currentTime);
});
audio.addEventListener('error', () => {
  $('status').textContent = 'Не удалось загрузить аудио по этой ссылке';
});

$('seek').addEventListener('input', () => { dragging = true; });
$('seek').addEventListener('change', () => {
  if (audio.duration) audio.currentTime = (Number($('seek').value) / 1000) * audio.duration;
  dragging = false;
});
$('volume').addEventListener('input', event => {
  audio.volume = Number(event.target.value);
});

audio.volume = 0.8;
init();
