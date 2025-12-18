/* sound.js : プログラムで効果音を生成するシンセサイザー */

// オーディオコンテキストの作成
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx = new AudioContext();

// ユーザーの初回操作時にオーディオエンジンを起動（ブラウザの制限対策）
function initAudio() {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// 基本的なビープ音生成
function playTone(freq, type, duration, startTime = 0, vol = 0.1) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type; // 'sine', 'square', 'sawtooth', 'triangle'
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(vol, audioCtx.currentTime + startTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + startTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(audioCtx.currentTime + startTime);
    osc.stop(audioCtx.currentTime + startTime + duration);
}

// ⭕ 正解音（コンボで音程が上がる！）
function playCorrectSound(combo) {
    initAudio();
    // コンボが高いほど音程(ピッチ)を上げる
    // 基本880Hz(ラ)から、コンボごとに少しずつ高く
    let baseFreq = 880 + (combo * 50); 
    if (baseFreq > 2000) baseFreq = 2000; // 耳が痛くならないよう上限

    // "コリン♪" という2音
    playTone(baseFreq, 'sine', 0.1, 0, 0.1);
    playTone(baseFreq * 1.5, 'sine', 0.2, 0.05, 0.1);
}

// ⚡ 即答音（キュイン！というパチンコ風の高音）
function playInstantSound() {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'triangle'; // 鋭い音
    
    // 周波数を急激に変化させる（キュイーーーン！）
    osc.frequency.setValueAtTime(1000, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(3000, audioCtx.currentTime + 0.1); // 上がる
    osc.frequency.linearRampToValueAtTime(1000, audioCtx.currentTime + 0.3); // 下がる
    osc.frequency.linearRampToValueAtTime(4000, audioCtx.currentTime + 0.5); // また上がる

    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.6);
}

// ❌ ミス音（ブブー…）
function playMissSound() {
    initAudio();
    playTone(150, 'sawtooth', 0.3, 0, 0.15); // 低いノコギリ波
    playTone(100, 'sawtooth', 0.3, 0.1, 0.15);
}

// 🎺 レベルアップ音（ファンファーレ風）
function playLevelUpSound() {
    initAudio();
    // ド・ミ・ソ・ド〜♪
    playTone(523.25, 'square', 0.1, 0, 0.1); // ド
    playTone(659.25, 'square', 0.1, 0.1, 0.1); // ミ
    playTone(783.99, 'square', 0.1, 0.2, 0.1); // ソ
    playTone(1046.50, 'square', 0.4, 0.3, 0.1); // 高いド
}

// 🎆 花火音（ドン！パチパチ…ノイズを使う）
function playFireworkSound() {
    initAudio();
    // 簡易的な爆発音
    const bufferSize = audioCtx.sampleRate * 0.5; // 0.5秒
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1; // ホワイトノイズ
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    const gain = audioCtx.createGain();
    
    // 音量エンベロープ（アタック強め、すぐ消える）
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);

    noise.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start();
}