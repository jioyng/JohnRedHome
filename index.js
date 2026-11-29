// ===== 게임 목록 =====
// 게임을 추가/수정하려면 아래 항목만 바꾸면 됩니다.
//   name  : 버튼에 보이는 게임 이름
//   url   : 눌렀을 때 이동할 게임(PWA) 주소
//   icon  : 게임 아이콘 이미지 경로 (없으면 비워두면 이름 첫 글자가 표시됨)
//   sound : 눌렀을 때 나는 소리
const GAMES = [
  { name: 'DodgeVertex', url: 'https://jioyng.github.io/DodgeVertex/', icon: './images/games/dodgevertex.png', sound: './sounds/bubbles.mp3' },
  { name: 'gd2026', url: 'https://jioyng.github.io/gd2026/', icon: './images/games/gd2026.png', sound: './sounds/clay.mp3' },
  { name: 'Game 3', url: '#', icon: '', sound: './sounds/confetti.mp3' },
  { name: 'Game 4', url: '#', icon: '', sound: './sounds/glimmer.mp3' },
  { name: 'Game 5', url: '#', icon: '', sound: './sounds/moon.mp3' },
  { name: 'Game 6', url: '#', icon: '', sound: './sounds/ufo.mp3' },
  { name: 'Game 7', url: '#', icon: '', sound: './sounds/synth7.wav' },
  { name: 'Game 8', url: '#', icon: '', sound: './sounds/synth8.wav' },
  { name: 'Game 9', url: '#', icon: '', sound: './sounds/synth9.wav' },
];

// 소리가 들린 뒤 이동하도록 잠깐 기다리는 시간(ms)
const LINK_DELAY = 350;

window.addEventListener('load', () => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('serviceWorker.js')
      .then(() => console.log('Service Worker Registered'))
      .catch(() => console.log('Service Worker Registration Failed'));
  }

  const padsEl = document.getElementById('pads');

  GAMES.forEach((game, index) => {
    const pad = document.createElement('a');
    pad.className = 'pad pad' + (index + 1);
    pad.href = game.url;
    pad.setAttribute('aria-label', game.name);

    const iconBox = document.createElement('span');
    iconBox.className = 'pad-icon';
    if (game.icon) {
      const img = document.createElement('img');
      img.src = game.icon;
      img.alt = '';
      iconBox.appendChild(img);
    } else {
      iconBox.textContent = game.name.charAt(0);
    }

    const label = document.createElement('span');
    label.className = 'pad-name';
    label.textContent = game.name;

    const audio = document.createElement('audio');
    audio.className = 'sound';
    audio.src = game.sound;
    audio.preload = 'auto';

    pad.append(iconBox, label, audio);

    pad.addEventListener('click', (e) => {
      e.preventDefault();
      // 게임 버튼을 누르면 배경음악은 끕니다 (다음 방문 때는 다시 ON)
      if (window.JohnRedBGM) window.JohnRedBGM.stop();
      audio.currentTime = 0;
      audio.play().catch(() => {});
      pad.classList.add('hit');
      setTimeout(() => pad.classList.remove('hit'), 200);

      // 주소가 아직 '#' 이면 소리만 납니다
      if (game.url && game.url !== '#') {
        setTimeout(() => { window.location.href = game.url; }, LINK_DELAY);
      }
    });

    padsEl.appendChild(pad);
  });
});
