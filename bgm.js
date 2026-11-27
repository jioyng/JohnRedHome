// ===== 사이버틱 배경음악 (Web Audio 로 실시간 합성, 음원 파일 없음) =====
// 브라우저 정책상 소리는 사용자가 화면을 한 번 누른 뒤부터 나옵니다.
(function () {
  const BPM = 112;
  const STEP = 60 / BPM / 4;          // 16분음표 길이(초)
  const VOLUME = 0.22;                 // 전체 음량 (0 ~ 1)
  const STORAGE_KEY = 'johnred-bgm';

  // A 단조 계열 코드 진행: Am - F - C - G (마디마다 바뀜)
  const ROOTS = [45, 41, 48, 43];      // MIDI 음 번호 (베이스)
  const CHORDS = [
    [57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]
  ];
  const ARP = [0, 1, 2, 1, 0, 2, 1, 2];

  let ctx, master, filter, delay, timer;
  let step = 0, nextTime = 0, playing = false;

  const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // 신스 소리용 필터 + 에코
    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    filter.Q.value = 8;
    delay = ctx.createDelay();
    delay.delayTime.value = STEP * 3;
    const fb = ctx.createGain();
    fb.gain.value = 0.35;
    filter.connect(master);
    filter.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(master);
  }

  function tone(type, f, t, dur, vol, dest) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function kick(t) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.3);
  }

  let noiseBuf;
  function hat(t, vol) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(hp); hp.connect(g); g.connect(master);
    s.start(t); s.stop(t + 0.06);
  }

  function playStep(s, t) {
    const bar = Math.floor(s / 16) % 4;
    const i = s % 16;

    // 필터가 천천히 열렸다 닫히며 '우웅' 하는 느낌
    filter.frequency.setTargetAtTime(900 + 900 * Math.sin(s / 24), t, 0.1);

    if (i % 4 === 0) kick(t);
    hat(t, i % 4 === 2 ? 0.25 : 0.08);

    // 베이스: 8분음표로 통통 튀는 패턴
    if (i % 2 === 0) {
      const oct = (i === 6 || i === 14) ? 12 : 0;
      tone('sawtooth', freq(ROOTS[bar] - 12 + oct), t, STEP * 1.6, 0.28, filter);
    }

    // 아르페지오 신스
    const chord = CHORDS[bar];
    const n = chord[ARP[i % 8]] + (i >= 8 ? 12 : 0);
    tone('square', freq(n), t, STEP * 0.9, 0.07, filter);

    // 마디 시작마다 은은한 패드
    if (i === 0) chord.forEach((m) => tone('triangle', freq(m), t, STEP * 15, 0.05, master));
  }

  function scheduler() {
    while (nextTime < ctx.currentTime + 0.12) {
      playStep(step, nextTime);
      nextTime += STEP;
      step++;
    }
  }

  function start() {
    if (!ctx) setup();
    const p = ctx.resume();
    if (p && p.catch) p.catch(() => {});
    if (playing) return;
    playing = true;
    nextTime = ctx.currentTime + 0.05;
    clearInterval(timer);
    timer = setInterval(scheduler, 25);
    const g = master.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(0, ctx.currentTime);
    g.linearRampToValueAtTime(VOLUME, ctx.currentTime + 1);
    updateButton();
  }

  // 끄기: 소리를 짧게 줄인 뒤 오디오 자체를 멈춰서(suspend) 확실히 조용하게
  function stop() {
    if (!playing) return;
    playing = false;
    clearInterval(timer);
    if (ctx) {
      const g = master.gain;
      g.cancelScheduledValues(ctx.currentTime);
      g.setValueAtTime(g.value, ctx.currentTime);
      g.linearRampToValueAtTime(0, ctx.currentTime + 0.1);
      setTimeout(() => { if (!playing) ctx.suspend().catch(() => {}); }, 150);
    }
    updateButton();
  }

  // ===== 화면 오른쪽 위 BGM 켜기/끄기 버튼 =====
  let btn;
  function updateButton() {
    if (!btn) return;
    btn.textContent = playing ? '♪ BGM ON' : '♪ BGM OFF';
    btn.classList.toggle('off', !playing);
  }

  function savePref(on) { try { localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off'); } catch (e) {} }
  function loadPref() { try { return localStorage.getItem(STORAGE_KEY) !== 'off'; } catch (e) { return true; } }

  window.addEventListener('load', () => {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bgm-toggle';
    btn.textContent = '♪ BGM ON';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (playing) { stop(); savePref(false); } else { start(); savePref(true); }
    });
    document.body.appendChild(btn);

    // 기본은 ON: 페이지가 열리면 바로 재생을 시도합니다.
    // 브라우저가 자동재생을 막으면, 화면을 처음 누르는 순간 시작됩니다.
    // 이전에 OFF 로 꺼둔 경우에만 꺼진 상태로 시작합니다.
    if (!loadPref()) { updateButton(); return; }

    start();
    if (ctx.state === 'running') return;

    // 자동재생이 막힌 경우: 화면 어디든 처음 누르면 소리가 나기 시작
    // (BGM 버튼을 누른 경우는 버튼 자체가 음악을 끕니다)
    const unlock = () => {
      ['pointerdown', 'touchend', 'keydown'].forEach((t) => document.removeEventListener(t, unlock, true));
      if (playing) ctx.resume();
    };
    ['pointerdown', 'touchend', 'keydown'].forEach((t) => document.addEventListener(t, unlock, true));
  });

  // 게임에서 '뒤로 가기'로 돌아오면 (끄기로 해둔 경우가 아니면) 다시 ON
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && btn && loadPref()) start();
  });

  window.JohnRedBGM = { start, stop };
})();
