/* mode_survival.js : サバイバル（億り人）モード v4.8
   - 55問目以降の難題（コード・逆引き）出現率を段階的に緩和
     (30% -> 35% -> 40% -> 45% -> 50%上限)
   - 間違えた時に、正解のボタンをハイライト表示するように機能追加
*/

let survivalHP = 100;
let survivalMaxHP = 100;
let survivalAssets = 0; 
let survivalCombo = 0;
let survivalCount = 0; 
let survivalTimerID = null;
let currentLevel = 1;
let isSurvivalPlaying = false; 
let questionStartTime = 0;

function startSurvivalGame() {
    if(typeof initAudio === 'function') initAudio();

    survivalHP = 100;
    survivalAssets = 100000; 
    
    survivalCombo = 0;
    survivalCount = 0;
    currentLevel = 1;
    isSurvivalPlaying = false; 
    
    const bar = document.getElementById('survival-hp-bar');
    bar.style.width = '100%';
    bar.style.backgroundColor = 'var(--success)';
    
    document.getElementById('survival-assets').textContent = survivalAssets.toLocaleString() + '円';
    document.getElementById('survival-combo').textContent = '';
    document.getElementById('survival-combo').style.opacity = '0';
    document.getElementById('floating-score-container').innerHTML = ''; 
    
    document.getElementById('survival-level').textContent = 'LV.1';
    document.getElementById('survival-q-count').textContent = '1問目';

    showScreen('screen-survival');
    
    document.getElementById('survival-answer-area').style.display = 'none';
    document.getElementById('survival-btn-area').innerHTML = "";
    document.getElementById('survival-q-text').textContent = "READY...";

    startCountdown();
}

function startCountdown() {
    let count = 3;
    const overlay = document.createElement('div');
    overlay.id = 'countdown-overlay';
    overlay.style.cssText = "position:absolute; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); display:flex; justify-content:center; align-items:center; z-index:50; color:white; font-size:6rem; font-weight:900;";
    overlay.textContent = count;
    document.querySelector('.container').appendChild(overlay);

    const timer = setInterval(() => {
        count--;
        if (count > 0) {
            if(typeof playTone === 'function') playTone(800, 'sine', 0.1);
            overlay.textContent = count;
            overlay.style.transform = "scale(1.2)";
            setTimeout(()=> overlay.style.transform = "scale(1)", 100);
        } else if (count === 0) {
            if(typeof playTone === 'function') playTone(1200, 'square', 0.3);
            overlay.textContent = "GO!!";
            overlay.style.color = "#ffeb3b";
        } else {
            clearInterval(timer);
            overlay.remove(); 
            realStart(); 
        }
    }, 800);
}

function realStart() {
    isSurvivalPlaying = true;
    loadSurvivalQuestion();
    if(survivalTimerID) clearInterval(survivalTimerID);
    survivalTimerID = setInterval(updateSurvivalHP, 100);
}

// ★修正：確率設定を段階的に変更
function getLevelSettings(count) {
    let mixProb = 0; 

    if (count < 10) mixProb = 0.10;       
    else if (count < 30) mixProb = 0.12;  
    else if (count < 55) mixProb = 0.15;  
    // 55問以降、段階的に上昇
    else if (count < 60) mixProb = 0.30;
    else if (count < 65) mixProb = 0.35;
    else if (count < 70) mixProb = 0.40;
    else if (count < 75) mixProb = 0.45;
    else mixProb = 0.50; // 上限50%

    // レベル設定
    if (count < 5)   return { lv: 1, choices: 3, pool: '225', hpDec: 0.05, damageMult: 0.1, msg: "", mixProb: mixProb };
    if (count < 10)  return { lv: 2, choices: 4, pool: '225', hpDec: 0.08, damageMult: 0.2, msg: "選択肢増加！", mixProb: mixProb };
    if (count < 15)  return { lv: 3, choices: 4, pool: '225', hpDec: 0.12, damageMult: 0.3, msg: "SPEED UP", mixProb: mixProb }; 
    if (count < 20)  return { lv: 4, choices: 4, pool: 'ALL', hpDec: 0.16, damageMult: 0.4, msg: "全銘柄 解放！", mixProb: mixProb };
    if (count < 25)  return { lv: 5, choices: 5, pool: 'ALL', hpDec: 0.20, damageMult: 0.5, msg: "5択モード！", mixProb: mixProb };
    if (count < 30)  return { lv: 6, choices: 5, pool: 'ALL', hpDec: 0.24, damageMult: 0.6, msg: "SPEED UP", mixProb: mixProb };
    if (count < 35)  return { lv: 7, choices: 5, pool: 'ALL', hpDec: 0.28, damageMult: 0.8, msg: "SPEED UP", mixProb: mixProb };
    if (count < 40)  return { lv: 8, choices: 6, pool: 'ALL', hpDec: 0.35, damageMult: 1.0, msg: "6択 地獄！！", mixProb: mixProb };
    if (count < 45)  return { lv: 9, choices: 6, pool: 'ALL', hpDec: 0.40, damageMult: 1.2, msg: "限界突破...", mixProb: mixProb };
    if (count < 50)  return { lv: 10, choices: 6, pool: 'ALL', hpDec: 0.45, damageMult: 1.4, msg: "超・限界突破", mixProb: mixProb };
    if (count < 55)  return { lv: 11, choices: 6, pool: 'ALL', hpDec: 0.50, damageMult: 1.6, msg: "極・限界突破", mixProb: mixProb };
    
    let extra = count - 55;
    return { lv: 12 + Math.floor(extra/5), choices: 6, pool: 'ALL', hpDec: 0.55 + (extra * 0.02), damageMult: 2.0, msg: "コード地獄変", mixProb: mixProb };
}

function updateSurvivalHP() {
    if (!isSurvivalPlaying) return;
    const settings = getLevelSettings(survivalCount);
    survivalHP -= settings.hpDec;

    if (survivalHP <= 0) {
        survivalHP = 0;
        updateSurvivalUI();
        gameOverSurvival();
    } else {
        updateSurvivalUI();
    }
}

function updateSurvivalUI() {
    const bar = document.getElementById('survival-hp-bar');
    bar.style.width = survivalHP + '%';
    if (survivalHP < 30) bar.style.backgroundColor = 'var(--danger)';
    else if (survivalHP < 60) bar.style.backgroundColor = 'var(--warning)';
    else bar.style.backgroundColor = 'var(--success)';
}

function loadSurvivalQuestion() {
    const settings = getLevelSettings(survivalCount);
    currentLevel = settings.lv;

    document.getElementById('survival-level').textContent = `LV.${currentLevel}`;
    document.getElementById('survival-q-count').textContent = `${survivalCount + 1}問目`;

    let usePool = (settings.pool === '225') ? stockData225 : [...stockData225, ...stockDataTopics];
    const qItem = usePool[Math.floor(Math.random() * usePool.length)];

    // クイズタイプの決定
    let quizType = 0;
    if (Math.random() < settings.mixProb) {
        quizType = (Math.random() < 0.5) ? 1 : 2;
    }

    let qText = "";
    if (quizType === 0) {
        qText = qItem.t; 
    } else if (quizType === 1) {
        qText = `【 ${qItem.n} 】の証券コードは？`;
    } else {
        qText = `証券コード【 ${qItem.c} 】の企業は？`;
    }
    
    const qTextEl = document.getElementById('survival-q-text');
    qTextEl.textContent = qText;
    
    if (quizType !== 0) {
        qTextEl.style.fontSize = "1.5rem";
        qTextEl.style.textAlign = "center";
    } else {
        qTextEl.style.fontSize = "1.2rem";
        qTextEl.style.textAlign = "left";
    }

    document.getElementById('survival-ans-text').textContent = "???"; 
    document.getElementById('survival-info').innerHTML = ""; 
    document.getElementById('survival-answer-area').style.display = 'block';

    const btnArea = document.getElementById('survival-btn-area');
    btnArea.innerHTML = ""; 

    const firstChar = qItem.c.charAt(0);
    let distractors = usePool.filter(x => x.c !== qItem.c && x.c.charAt(0) === firstChar);
    if (distractors.length < settings.choices - 1) {
        let others = usePool.filter(x => x.c !== qItem.c);
        distractors = [...distractors, ...others];
    }
    distractors.sort(() => Math.random() - 0.5);
    distractors = distractors.slice(0, settings.choices - 1);

    let choices = [qItem, ...distractors];
    choices.sort(() => Math.random() - 0.5);

    choices.forEach(c => {
        const btn = document.createElement('button');
        btn.className = "choice-btn";
        if(settings.choices >= 5) btn.style.padding = "10px";

        // ★修正：後で正解判定に使うためにコードを記録しておく
        btn.dataset.code = c.c;

        if (quizType === 1) {
            btn.innerHTML = `<b style="font-size:1.2rem;">${c.c}</b>`;
            btn.style.textAlign = "center";
        } else if (quizType === 2) {
            btn.innerHTML = `<b style="font-size:1rem;">${c.n}</b>`;
        } else {
            btn.innerHTML = `<b>${c.n}</b> <span style="font-size:0.8em; color:#666;">(${c.c})</span>`;
        }

        btn.onclick = (e) => {
            if(!isSurvivalPlaying) return; 
            answerSurvival(c.c === qItem.c, qItem, e.currentTarget); 
        };
        btnArea.appendChild(btn);
    });

    questionStartTime = Date.now();
}

function answerSurvival(isCorrect, correctItem, clickedBtn) {
    if (isCorrect) {
        const prevSettings = getLevelSettings(survivalCount);
        survivalCombo++;
        survivalCount++;
        const newSettings = getLevelSettings(survivalCount);
        
        const elapsed = Date.now() - questionStartTime;
        const isInstant = elapsed <= 1500; 

        showCorrectEffect(clickedBtn, isInstant);
        
        if (isInstant) {
            if(typeof playInstantSound === 'function') playInstantSound(); 
            showInstantFlash(); 
            fireLightningConfetti(); 
        } else {
            if(typeof playCorrectSound === 'function') playCorrectSound(survivalCombo);
        }

        if (survivalCombo >= 15) { 
            shakeScreen(); 
            fireFireworks(); 
            if(typeof playFireworkSound === 'function') playFireworkSound();
        }
        else if (survivalCombo >= 10) { 
            fireFireworks(); 
        }
        else if (survivalCombo >= 5) { 
            confetti({ particleCount: 30, spread: 60, origin: { y: 0.6 }, colors:['#34a853', '#fbbc04', '#4285f4'] }); 
        }

        let rate = 0.10; 
        if (survivalCombo >= 15) rate += 0.08;      
        else if (survivalCombo >= 10) rate += 0.05; 
        else if (survivalCombo >= 5) rate += 0.02;  
        
        if (isInstant) {
            rate += 0.03;
        }

        let gain = Math.floor(survivalAssets * rate);
        if(gain < 1000) gain = 1000;

        survivalAssets += gain;
        showFloatingScore(gain, isInstant);

        let recovery = 15; 
        survivalHP = Math.min(survivalMaxHP, survivalHP + recovery);

        document.getElementById('survival-assets').textContent = survivalAssets.toLocaleString() + '円';
        showComboEffect(survivalCombo);

        if (newSettings.lv > prevSettings.lv && newSettings.msg) {
            if(typeof playLevelUpSound === 'function') playLevelUpSound();
            showLevelUpEffect(newSettings.msg);
        }

        loadSurvivalQuestion();

    } else {
        const settings = getLevelSettings(survivalCount);
        survivalCombo = 0;
        let dmg = 30 * settings.damageMult;
        survivalHP -= dmg;
        
        if(typeof playMissSound === 'function') playMissSound();

        showDamageEffect();
        updateSurvivalUI();

        const ansArea = document.getElementById('survival-ans-text');
        ansArea.textContent = `正解: ${correctItem.n} (${correctItem.c})`; // コードも表示
        ansArea.style.color = "var(--danger)";

        // ★修正：間違えた時に正解のボタンを光らせる！
        const allBtns = document.querySelectorAll('#survival-btn-area .choice-btn');
        allBtns.forEach(b => {
            if(b.dataset.code === correctItem.c) {
                b.style.backgroundColor = "#fff0f5"; // 薄いピンク
                b.style.borderColor = "#ff4d4d";     // 赤枠
                b.style.color = "#d32f2f";
                b.innerHTML += " <span style='font-size:0.8rem; color:red; font-weight:bold;'>←正解</span>";
            } else {
                b.style.opacity = "0.5";
            }
        });
        
        if (survivalHP > 0) {
            isSurvivalPlaying = false;
            // 復習の時間（1.5秒）を作ってから次へ
            setTimeout(() => {
                ansArea.textContent = "???";
                ansArea.style.color = "var(--success)";
                isSurvivalPlaying = true; 
                loadSurvivalQuestion();
            }, 1500); 
        } else {
            gameOverSurvival();
        }
    }
}

function showInstantFlash() {
    const flash = document.createElement('div');
    flash.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:white; opacity:0; z-index:100; pointer-events:none;";
    document.body.appendChild(flash);
    flash.animate([
        { opacity: 0.6 },
        { opacity: 0 }
    ], { duration: 300 }).onfinish = () => flash.remove();
}

function fireLightningConfetti() {
    confetti({
        particleCount: 50, spread: 100, origin: { y: 0.6 }, 
        colors: ['#FFD700', '#FFFF00', '#FFFFFF'], startVelocity: 40,
    });
}

function showFloatingScore(amount, isInstant) {
    const container = document.getElementById('floating-score-container');
    const el = document.createElement('div');
    
    let text = "+" + amount.toLocaleString();
    let color = "#fbbc04"; 
    let scale = 1.0;
    let duration = 800;

    if (isInstant) {
        text = "⚡⚡即答!! " + text; 
        color = "#ffeb3b"; 
        scale = 1.5;
        duration = 1000;
    }

    el.textContent = text;
    el.style.cssText = `position:absolute; top:50%; left:50%; transform:translate(-50%, -50%) scale(${scale}); font-size:1.2rem; font-weight:bold; color:${color}; text-shadow:1px 1px 0 #000; pointer-events:none; opacity:1; white-space:nowrap; z-index:30;`;
    container.appendChild(el);

    el.animate([
        { transform: `translate(-50%, 0) scale(${scale})`, opacity: 1 },
        { transform: `translate(-50%, -100px) scale(${scale})`, opacity: 0 }
    ], {
        duration: duration,
        easing: 'ease-out'
    }).onfinish = () => el.remove();
}

function shakeScreen() {
    const container = document.querySelector('.container');
    container.animate([
        { transform: 'translate(0, 0)' },
        { transform: 'translate(-5px, 0)' },
        { transform: 'translate(5px, 0)' },
        { transform: 'translate(-5px, 0)' },
        { transform: 'translate(5px, 0)' },
        { transform: 'translate(0, 0)' }
    ], { duration: 300 });
}

function fireFireworks() {
    var duration = 500;
    var animationEnd = Date.now() + duration;
    var defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };
    function randomInRange(min, max) { return Math.random() * (max - min) + min; }
    var interval = setInterval(function() {
        var timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) { return clearInterval(interval); }
        var particleCount = 50 * (timeLeft / duration);
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.9), y: Math.random() - 0.2 } }));
    }, 100);
}

function showCorrectEffect(targetBtn, isRainbow) {
    const rect = targetBtn.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const mark = document.createElement('div');
    mark.textContent = "◎";
    
    let className = isRainbow ? "rainbow-mode" : "";
    let colorStyle = isRainbow ? "" : "color:#34a853;";

    mark.className = className;
    mark.style.cssText = `position:fixed; top:${centerY}px; left:${centerX}px; transform:translate(-50%, -50%) scale(0); ${colorStyle} font-size:6rem; font-weight:900; z-index:999; opacity:0; text-shadow:0 0 10px white; pointer-events:none;`;
    
    document.body.appendChild(mark); 
    
    mark.animate([
        { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1.2)', opacity: 1 },
        { transform: 'translate(-50%, -50%) scale(1.5)', opacity: 0 }
    ], { duration: 400, easing: 'ease-out' }).onfinish = () => mark.remove();
}

function showComboEffect(combo) {
    const el = document.getElementById('survival-combo');
    el.textContent = `${combo} COMBO!`;
    
    if(combo >= 15) {
        el.className = "rainbow-mode";
        el.style.fontSize = "2.5rem"; 
    } else {
        el.className = "";
        el.style.fontSize = "1.8rem"; 
    }

    el.style.opacity = '1';
    el.style.transform = 'scale(1.3)'; 
    setTimeout(() => {
        el.style.transform = 'scale(1)';
        el.style.opacity = '0';
    }, 600);
}

function showLevelUpEffect(msg) {
    const old = document.getElementById('level-up-overlay');
    if(old) old.remove();
    const div = document.createElement('div');
    div.id = 'level-up-overlay';
    div.style.cssText = "position:absolute; top:40%; left:0; width:100%; text-align:center; pointer-events:none; z-index:20; animation: popIn 0.5s forwards;";
    div.innerHTML = "<div style='font-size:4rem; font-weight:900; color:#fff; -webkit-text-stroke:2px #000; text-shadow:0 0 20px gold;'>LEVEL UP!</div><div style='font-size:1.5rem; font-weight:bold; color:#fff; text-shadow:0 0 5px #000;'>" + msg + "</div>";
    document.getElementById('screen-survival').appendChild(div);
    confetti({ particleCount: 80, spread: 80, origin: { y: 0.5 } });
    setTimeout(() => {
        div.style.opacity = '0';
        div.style.transition = 'opacity 0.5s';
        setTimeout(() => div.remove(), 500);
    }, 3000); 
}

function showDamageEffect() {
    document.body.classList.add('error-bg');
    setTimeout(() => document.body.classList.remove('error-bg'), 300);
}

function gameOverSurvival() {
    clearInterval(survivalTimerID);
    isSurvivalPlaying = false;
    showScreen('screen-result');
    
    document.getElementById('result-difficulty').textContent = "🔥 サバイバル結果";
    document.getElementById('result-label').textContent = "最終資産";
    const finalAssetsStr = survivalAssets.toLocaleString();
    const mainEl = document.getElementById('result-main');
    mainEl.textContent = finalAssetsStr + '円';
    mainEl.className = "animated-score score-gold";

    let rank = "C"; let comment = "退場...";
    if (survivalAssets >= 100000000) { rank = "SSS"; comment = "㊗️ 億り人達成！！"; fireConfetti(); } 
    else if (survivalAssets >= 50000000) { rank = "S"; comment = "カリスマ投資家"; fireConfetti(); } 
    else if (survivalAssets >= 30000000) { rank = "A"; comment = "凄腕トレーダー"; } 
    else if (survivalAssets >= 10000000) { rank = "B"; comment = "勝ち組"; }
    
    document.getElementById('result-rank-area').style.display = 'block';
    const rankEl = document.getElementById('rank-text');
    rankEl.textContent = rank;
    rankEl.className = "rank-title rank-" + rank.toLowerCase().replace("sss", "sss");
    document.getElementById('result-sub').textContent = `${survivalCount}問正解 / ${comment}`;

    const oldRetry = document.getElementById('survival-retry-btn');
    if(oldRetry) oldRetry.remove(); 

    const retryBtn = document.createElement('button');
    retryBtn.id = 'survival-retry-btn';
    retryBtn.className = 'btn';
    retryBtn.style.cssText = "background: linear-gradient(135deg, #FF512F, #DD2476); margin-top: 15px; box-shadow: 0 4px 15px rgba(221, 36, 118, 0.4); font-size:1.2rem;";
    retryBtn.innerHTML = "🔥 もう一度挑戦";
    retryBtn.onclick = startSurvivalGame;

    const topBtn = document.querySelector('#screen-result .btn[onclick*="location.reload"]');
    if(topBtn) {
        topBtn.parentNode.insertBefore(retryBtn, topBtn);
    }
}