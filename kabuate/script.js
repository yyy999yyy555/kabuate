/* script.js : 基本ゲームロジック（検定・エンドレス・早打ち） v4.6 */

let currentMode = ''; 
let difficulty = 'normal'; 
let questions = []; 
let currentQuestionIndex = 0; 
let score = 0; 
let correctCount = 0;

// 早打ち用
let rushTimer = 0;
let rushTimerID = null;
let rushInput = "";

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
    
    const quitBtn = document.getElementById('quit-btn');
    if (screenId === 'screen-menu' || screenId === 'screen-difficulty' || screenId === 'screen-result') {
        quitBtn.style.display = 'none';
    } else {
        quitBtn.style.display = 'block';
    }
}

function quitGame() {
    if(!confirm("ゲームを中断してトップに戻りますか？")) return;
    if(rushTimerID) clearInterval(rushTimerID);
    location.reload();
}

function selectDifficulty(diff) {
    difficulty = diff;
    if (currentMode === 'endless') {
        startGame('endless');
    } else {
        showScreen('screen-menu'); 
    }
}

function preStartGame(mode) {
    currentMode = mode;
    if (mode === 'endless') {
        showScreen('screen-difficulty');
    } else if (mode === 'rush') {
        startGame('rush');
    }
}

function startGame(mode) {
    if(typeof initAudio === 'function') initAudio(); 

    currentMode = mode;
    score = 0;
    correctCount = 0;
    currentQuestionIndex = 0;

    if (mode === 'kentei') {
        // 検定モード: 20問固定
        let pool = [...stockData225, ...stockDataTopics];
        questions = pool.sort(() => Math.random() - 0.5).slice(0, 20);
        showScreen('screen-kentei');
        loadKenteiQuestion();

    } else if (mode === 'endless') {
        // エンドレス
        let pool = (difficulty === 'easy') ? stockData225 : [...stockData225, ...stockDataTopics];
        questions = pool.sort(() => Math.random() - 0.5);
        showScreen('screen-quiz');
        document.getElementById('quiz-mode-title').textContent = "エンドレス";
        loadQuestion();

    } else if (mode === 'rush') {
        // 早打ち
        let pool = [...stockData225, ...stockDataTopics];
        questions = pool.sort(() => Math.random() - 0.5).slice(0, 20);
        showScreen('screen-rush');
        rushTimer = 0;
        score = 0; 
        startRush();
    }
}

/* --- エンドレスモード系 --- */
function loadQuestion() {
    const q = questions[currentQuestionIndex % questions.length];
    document.getElementById('quiz-progress').textContent = `${correctCount}問正解`;
    
    document.getElementById('quiz-text').textContent = q.t;
    document.getElementById('quiz-answer').style.display = 'none';
    
    const actionArea = document.getElementById('action-area');
    actionArea.innerHTML = "";

    let pool = (difficulty === 'easy') ? stockData225 : [...stockData225, ...stockDataTopics];
    const firstChar = q.c.charAt(0);
    let distractors = pool.filter(x => x.c !== q.c && x.c.charAt(0) === firstChar);
    if(distractors.length < 3) {
        let others = pool.filter(x => x.c !== q.c);
        distractors = [...distractors, ...others];
    }
    distractors.sort(() => Math.random() - 0.5);
    let choices = [q, ...distractors.slice(0, 3)];
    choices.sort(() => Math.random() - 0.5);

    choices.forEach(c => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.innerHTML = `<b>${c.n}</b> <span style="font-size:0.8em">(${c.c})</span>`;
        btn.onclick = () => checkAnswer(c.c === q.c, q);
        actionArea.appendChild(btn);
    });
}

function checkAnswer(isCorrect, qItem) {
    const ansArea = document.getElementById('quiz-answer');
    ansArea.style.display = 'block';
    
    document.getElementById('quiz-answer-text').textContent = isCorrect ? "正解！" : "不正解...";
    document.getElementById('quiz-answer-text').style.color = isCorrect ? "var(--success)" : "var(--accent)";
    
    document.getElementById('info-mc').textContent = qItem.mc + "億円";
    document.getElementById('info-per').textContent = qItem.per + "倍";

    if(isCorrect) {
        correctCount++;
        if(typeof playCorrectSound === 'function') playCorrectSound(1);
    } else {
        if(typeof playMissSound === 'function') playMissSound();
    }

    const nextBtn = document.createElement('button');
    nextBtn.className = 'btn';
    nextBtn.textContent = "次の問題へ";
    nextBtn.style.marginTop = "10px";
    nextBtn.onclick = () => {
        currentQuestionIndex++;
        loadQuestion();
    };
    
    const actionArea = document.getElementById('action-area');
    actionArea.innerHTML = "";
    actionArea.appendChild(nextBtn);
}

/* --- 検定モード系 --- */
function loadKenteiQuestion() {
    const q = questions[currentQuestionIndex];
    document.getElementById('kentei-progress').textContent = `Q. ${currentQuestionIndex + 1} / 20`;
    
    // 30%の確率で逆引き
    let isReverse = Math.random() < 0.3;
    let qText = "";
    
    if(isReverse) {
        document.getElementById('kentei-type').textContent = "社名あて";
        qText = `証券コード【 ${q.c} 】の企業は？`;
    } else {
        document.getElementById('kentei-type').textContent = "特色あて";
        qText = q.t;
    }

    document.getElementById('kentei-question').textContent = qText;
    
    const area = document.getElementById('kentei-choices');
    area.innerHTML = "";

    let pool = [...stockData225, ...stockDataTopics];
    const firstChar = q.c.charAt(0);
    let distractors = pool.filter(x => x.c !== q.c && x.c.charAt(0) === firstChar);
    if(distractors.length < 3) {
        let others = pool.filter(x => x.c !== q.c);
        distractors = [...distractors, ...others];
    }
    distractors.sort(() => Math.random() - 0.5);
    let choices = [q, ...distractors.slice(0, 3)];
    choices.sort(() => Math.random() - 0.5);

    choices.forEach(c => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        
        // ★修正：ボタンに「正解かどうか」の情報を埋め込んでおく
        btn.dataset.isCorrect = (c.c === q.c) ? "true" : "false";

        if(isReverse) {
            btn.innerHTML = `<b>${c.n}</b>`;
        } else {
            btn.innerHTML = `<b>${c.n}</b> <span style="font-size:0.8em">(${c.c})</span>`;
        }
        btn.onclick = (e) => answerKentei(c.c === q.c, e.currentTarget);
        area.appendChild(btn);
    });
}

function answerKentei(isCorrect, clickedBtn) {
    // ★修正：連打防止のため、全ボタンを一時的に無効化
    const allBtns = document.querySelectorAll('#kentei-choices .choice-btn');
    allBtns.forEach(b => b.disabled = true);

    let waitTime = 1500; // 次へ進むまでの時間

    if (isCorrect) {
        score += 10;
        correctCount++;
        // 正解演出（◎、緑色）
        showVisualEffect(clickedBtn, "◎", "#34a853");
        if(typeof playCorrectSound === 'function') playCorrectSound(1); 
        
        // 正解時はサクサク進むなら短くてもいいが、余韻のため少し待つ
        waitTime = 800; 
    } else {
        // 不正解演出（×、赤色）
        if(typeof playMissSound === 'function') playMissSound();
        showVisualEffect(clickedBtn, "×", "#FF6B6B"); 

        // ★修正：正解のボタンを探してハイライトする！
        allBtns.forEach(b => {
            if (b.dataset.isCorrect === "true") {
                b.style.background = "#fff0f5"; // 薄いピンク背景
                b.style.borderColor = "#FF6B6B"; // 赤枠
                b.style.color = "#d32f2f";
                b.style.fontWeight = "900";
                
                // 「これが正解！」という吹き出し的なものを出してもいいが、今回は色で強調
                b.innerHTML += " <span style='color:red; font-size:0.8em;'>←正解</span>";
            } else {
                b.style.opacity = "0.5"; // 他の選択肢を薄くする
            }
        });
        
        // 不正解時はしっかり確認できるように時間を長めに
        waitTime = 2000; 
    }

    currentQuestionIndex++;
    if (currentQuestionIndex < questions.length) {
        setTimeout(loadKenteiQuestion, waitTime);
    } else {
        setTimeout(finishKentei, waitTime);
    }
}

function finishKentei() {
    showScreen('screen-result');
    document.getElementById('result-difficulty').textContent = "👑 カブアテ！検定 結果";
    document.getElementById('result-label').textContent = "正解数";
    document.getElementById('result-main').textContent = `${correctCount} / 20`;
    document.getElementById('result-main').className = "animated-score";

    let rank = "B";
    if (correctCount === 20) rank = "SSS";
    else if (correctCount >= 18) rank = "S";
    else if (correctCount >= 15) rank = "A";
    else if (correctCount >= 10) rank = "B";
    else rank = "C";

    document.getElementById('result-rank-area').style.display = 'block';
    const rankEl = document.getElementById('rank-text');
    rankEl.textContent = rank;
    rankEl.className = "rank-title rank-" + rank;

    let comment = "";
    if(rank==="SSS") { comment = "神の領域！"; fireConfetti(); }
    else if(rank==="S") { comment = "プロ級の相場観！"; fireConfetti(); }
    else if(rank==="A") { comment = "素晴らしい知識！"; }
    else comment = "まだまだ伸びしろあり！";

    document.getElementById('result-sub').textContent = comment;
}

/* --- エフェクト共通関数 (汎用化) --- */
function showVisualEffect(targetBtn, text = "◎", color = "#34a853") {
    const rect = targetBtn.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const mark = document.createElement('div');
    mark.textContent = text;
    // 色と文字を引数で変更できるように修正
    mark.style.cssText = `position:fixed; top:${centerY}px; left:${centerX}px; transform:translate(-50%, -50%) scale(0); color:${color}; font-size:6rem; font-weight:900; z-index:999; opacity:0; text-shadow:0 0 10px white; pointer-events:none;`;
    
    document.body.appendChild(mark); 
    
    mark.animate([
        { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1.2)', opacity: 1 },
        { transform: 'translate(-50%, -50%) scale(1.5)', opacity: 0 }
    ], { duration: 400, easing: 'ease-out' }).onfinish = () => mark.remove();
}

/* --- 早打ちモード系 --- */
function startRush() {
    rushTimer = 0;
    rushInput = "";
    updateRushUI();
    loadRushQuestion();
    if(rushTimerID) clearInterval(rushTimerID);
    rushTimerID = setInterval(() => {
        rushTimer += 0.1;
        document.getElementById('rush-timer').textContent = rushTimer.toFixed(1) + "s";
    }, 100);
}

function loadRushQuestion() {
    if(currentQuestionIndex >= questions.length) {
        finishRush();
        return;
    }
    const q = questions[currentQuestionIndex];
    document.getElementById('rush-progress').textContent = `${currentQuestionIndex + 1} / 20`;
    document.getElementById('rush-name').textContent = q.n;
    rushInput = "";
    updateRushUI();
}

function typeKey(key) {
    if(key === 'BS') {
        rushInput = rushInput.slice(0, -1);
    } else {
        if(rushInput.length < 4) rushInput += key;
    }
    updateRushUI();
}

function updateRushUI() {
    document.getElementById('rush-input').textContent = rushInput;
}

function submitRush() {
    const q = questions[currentQuestionIndex];
    if (rushInput === q.c) {
        if(typeof playCorrectSound === 'function') playCorrectSound(1);
        currentQuestionIndex++;
        loadRushQuestion();
    } else {
        if(typeof playMissSound === 'function') playMissSound();
        rushTimer += 5.0; 
        document.getElementById('rush-input').animate([
            { transform: 'translateX(0)' },
            { transform: 'translateX(-10px)' },
            { transform: 'translateX(10px)' },
            { transform: 'translateX(0)' }
        ], { duration: 200 });
        rushInput = "";
        updateRushUI();
    }
}

function finishRush() {
    clearInterval(rushTimerID);
    showScreen('screen-result');
    document.getElementById('result-difficulty').textContent = "⚡ 銘柄コード早打ち 結果";
    document.getElementById('result-label').textContent = "タイム";
    document.getElementById('result-main').textContent = rushTimer.toFixed(2) + "秒";
    document.getElementById('result-main').className = "animated-score";

    let rank = "C";
    if (rushTimer < 60) rank = "SSS";
    else if (rushTimer < 90) rank = "S";
    else if (rushTimer < 120) rank = "A";
    else if (rushTimer < 150) rank = "B";

    document.getElementById('result-rank-area').style.display = 'block';
    const rankEl = document.getElementById('rank-text');
    rankEl.textContent = rank;
    rankEl.className = "rank-title rank-" + rank;

    if(rank==="SSS" || rank==="S") fireConfetti();
    document.getElementById('result-sub').textContent = "目指せ60秒切り！";
}

function fireConfetti() {
    if(typeof confetti === 'function') {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }
}