/**
 * Islombek IELTS - Professional Ta'lim Platformasi
 * Netlify/Vercel uchun moslashtirilgan
 */

// ==================== CONFIG ====================
const CONFIG = {
    // Netlify functions URL (production)
    API_URL: '/.netlify/functions',
    // LocalStorage keys
    STORAGE_KEYS: {
        user: 'islombek_ielts_user',
        results: 'islombek_ielts_results',
        settings: 'islombek_ielts_settings'
    }
};

// ==================== STATE ====================
const state = {
    user: JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.user)) || null,
    currentTest: null,
    answers: {},
    timer: null,
    timeLeft: 0,
    isRecording: false,
    recognition: null,
    transcript: ''
};

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    initSpeechRecognition();
    loadResults();
});

// ==================== NAVIGATION ====================
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId)?.classList.add('active');
    
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    document.querySelector(`.nav-link[onclick*="${pageId}"]`)?.classList.add('active');
    
    // Scroll to top
    window.scrollTo(0, 0);
    
    // Page specific actions
    if (pageId === 'results') loadResults();
}

function toggleMobileMenu() {
    document.getElementById('nav-links').classList.toggle('active');
}

// ==================== AUTH ====================
function checkAuth() {
    const userArea = document.getElementById('user-area');
    
    if (state.user) {
        userArea.innerHTML = `
            <div style="display: flex; align-items: center; gap: 12px;">
                <span style="color: var(--primary); font-weight: 600;">${state.user.name}</span>
                <button class="btn btn-secondary" onclick="logout()" style="padding: 10px 18px;">
                    <i class="fas fa-sign-out-alt"></i>
                </button>
            </div>
        `;
    } else {
        userArea.innerHTML = `
            <button class="btn btn-primary" onclick="openModal('login')">
                <i class="fas fa-sign-in-alt"></i> Kirish
            </button>
        `;
    }
}

async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    // Simple validation
    if (!email || !password) {
        showToast('Email va parolni kiriting', 'error');
        return;
    }
    
    // For demo - save user locally
    state.user = {
        id: 'user_' + Date.now(),
        name: email.split('@')[0],
        email: email,
        target_band: 7.0,
        created_at: new Date().toISOString()
    };
    
    localStorage.setItem(CONFIG.STORAGE_KEYS.user, JSON.stringify(state.user));
    checkAuth();
    closeModal('login');
    showToast(`Xush kelibsiz, ${state.user.name}! 🎉`, 'success');
}

async function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const target = document.getElementById('register-target').value;
    
    if (!name || !email || !password) {
        showToast('Barcha maydonlarni to\'ldiring', 'error');
        return;
    }
    
    state.user = {
        id: 'user_' + Date.now(),
        name: name,
        email: email,
        target_band: parseFloat(target),
        created_at: new Date().toISOString()
    };
    
    localStorage.setItem(CONFIG.STORAGE_KEYS.user, JSON.stringify(state.user));
    checkAuth();
    closeModal('register');
    showToast(`Muvaffaqiyatli ro'yxatdan o'tdingiz! 🎉`, 'success');
}

function logout() {
    state.user = null;
    localStorage.removeItem(CONFIG.STORAGE_KEYS.user);
    checkAuth();
    showToast('Chiqildi', 'info');
}

// ==================== MODALS ====================
function openModal(name) {
    document.getElementById(`${name}-modal`)?.classList.add('active');
}

function closeModal(name) {
    document.getElementById(`${name}-modal`)?.classList.remove('active');
}

function switchModal(to) {
    closeModal(to === 'login' ? 'register' : 'login');
    setTimeout(() => openModal(to), 200);
}

// ==================== READING TEST ====================
const READING_TESTS = [
    {
        id: 'reading_1',
        title: 'The Rise of Artificial Intelligence',
        passage: `<p><strong>The Rise of Artificial Intelligence</strong></p>
        
<p>Artificial Intelligence (AI) has become one of the most transformative technologies of the 21st century. From virtual assistants like Siri and Alexa to self-driving cars, AI is reshaping how we live and work.</p>

<p>The concept of AI dates back to the 1950s when computer scientist Alan Turing proposed the famous "Turing Test" to determine whether a machine could exhibit intelligent behavior indistinguishable from a human. Since then, AI has evolved dramatically, particularly with the advent of machine learning and deep learning algorithms.</p>

<p>Machine learning, a subset of AI, enables computers to learn from data without being explicitly programmed. This approach has led to breakthroughs in image recognition, natural language processing, and predictive analytics. Deep learning, which uses neural networks with multiple layers, has further accelerated progress in these areas.</p>

<p>Today, AI applications are ubiquitous. In healthcare, AI algorithms can detect diseases from medical images with accuracy rivaling human doctors. In finance, AI systems analyze market trends and make trading decisions in milliseconds. In education, AI-powered platforms personalize learning experiences for individual students.</p>

<p>However, the rapid advancement of AI also raises important ethical questions. Concerns about job displacement, privacy, and the potential misuse of AI technology have prompted calls for regulation and oversight. As AI continues to evolve, society must grapple with these challenges while harnessing its potential benefits.</p>`,
        questions: [
            { id: 1, type: 'multiple_choice', question: 'According to the passage, who proposed the Turing Test?', options: ['Albert Einstein', 'Alan Turing', 'Steve Jobs', 'Bill Gates'], correct: 1 },
            { id: 2, type: 'multiple_choice', question: 'What is machine learning described as in the passage?', options: ['A type of computer hardware', 'A subset of AI', 'A programming language', 'A social network'], correct: 1 },
            { id: 3, type: 'true_false_ng', question: 'Deep learning uses neural networks with single layers.', correct: 'FALSE' },
            { id: 4, type: 'true_false_ng', question: 'AI is used in healthcare to detect diseases from medical images.', correct: 'TRUE' },
            { id: 5, type: 'true_false_ng', question: 'The passage states that AI has no ethical concerns.', correct: 'FALSE' },
            { id: 6, type: 'fill_blank', question: 'The Turing Test determines whether a machine can exhibit _______ behavior.', correct: 'intelligent' },
            { id: 7, type: 'fill_blank', question: 'In finance, AI systems can make trading decisions in _______.', correct: 'milliseconds' },
            { id: 8, type: 'multiple_choice', question: 'What concern about AI is NOT mentioned in the passage?', options: ['Job displacement', 'Privacy', 'Climate change', 'Misuse of technology'], correct: 2 },
            { id: 9, type: 'multiple_choice', question: 'When did the concept of AI first emerge?', options: ['1920s', '1950s', '1980s', '2000s'], correct: 1 },
            { id: 10, type: 'true_false_ng', question: 'AI-powered platforms can personalize learning for students.', correct: 'TRUE' }
        ]
    }
];

function startReadingTest() {
    const test = READING_TESTS[0];
    state.currentTest = test;
    state.answers = {};
    
    const content = document.getElementById('reading-content');
    content.innerHTML = `
        <div class="reading-container">
            <div class="passage-area">
                <h3>${test.title}</h3>
                <div class="passage-text">${test.passage}</div>
            </div>
            <div class="questions-area">
                <h3>Savollar</h3>
                ${test.questions.map((q, i) => renderQuestion(q, i + 1)).join('')}
                <div class="submit-area">
                    <button class="btn btn-primary btn-lg" onclick="submitReadingTest()">
                        <i class="fas fa-check"></i> Testni Yakunlash
                    </button>
                </div>
            </div>
        </div>
    `;
    
    startTimer(60, 'reading-timer');
}

function renderQuestion(q, num) {
    let answerHtml = '';
    
    if (q.type === 'multiple_choice') {
        answerHtml = `
            <div class="options-list">
                ${q.options.map((opt, i) => `
                    <label class="option-item" onclick="selectOption(${q.id}, ${i})">
                        <input type="radio" name="q${q.id}" value="${i}">
                        <span class="option-radio"></span>
                        <span>${opt}</span>
                    </label>
                `).join('')}
            </div>
        `;
    } else if (q.type === 'true_false_ng') {
        answerHtml = `
            <div class="tf-options">
                <button class="tf-btn" onclick="selectTF(${q.id}, 'TRUE')">TRUE</button>
                <button class="tf-btn" onclick="selectTF(${q.id}, 'FALSE')">FALSE</button>
                <button class="tf-btn" onclick="selectTF(${q.id}, 'NOT GIVEN')">NOT GIVEN</button>
            </div>
        `;
    } else if (q.type === 'fill_blank') {
        answerHtml = `
            <input type="text" class="fill-input" placeholder="Javobingizni yozing..." 
                   oninput="state.answers['${q.id}'] = this.value">
        `;
    }
    
    return `
        <div class="question-item" id="question-${q.id}">
            <span class="question-num">${num}</span>
            <p class="question-text">${q.question}</p>
            ${answerHtml}
        </div>
    `;
}

function selectOption(qId, optIndex) {
    state.answers[qId] = optIndex;
    document.querySelectorAll(`#question-${qId} .option-item`).forEach((el, i) => {
        el.classList.toggle('selected', i === optIndex);
    });
}

function selectTF(qId, value) {
    state.answers[qId] = value;
    document.querySelectorAll(`#question-${qId} .tf-btn`).forEach(el => {
        el.classList.toggle('selected', el.textContent === value);
    });
}

function submitReadingTest() {
    stopTimer();
    
    const test = state.currentTest;
    let correct = 0;
    const results = [];
    
    test.questions.forEach(q => {
        const userAnswer = state.answers[q.id];
        let isCorrect = false;
        
        if (q.type === 'multiple_choice') {
            isCorrect = userAnswer === q.correct;
        } else if (q.type === 'true_false_ng') {
            isCorrect = userAnswer === q.correct;
        } else if (q.type === 'fill_blank') {
            isCorrect = (userAnswer || '').toLowerCase().trim() === q.correct.toLowerCase().trim();
        }
        
        if (isCorrect) correct++;
        results.push({ qId: q.id, userAnswer, correct: q.correct, isCorrect });
    });
    
    const bandScore = calculateBandScore(correct, test.questions.length);
    saveResult('reading', bandScore, correct, test.questions.length);
    showTestResult('Reading', bandScore, correct, test.questions.length, results);
}

// ==================== LISTENING TEST ====================
const LISTENING_TESTS = [
    {
        id: 'listening_1',
        title: 'Library Information',
        audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        questions: [
            { id: 1, type: 'fill_blank', question: 'The library opens at _______ am.', correct: '9' },
            { id: 2, type: 'multiple_choice', question: 'What is the main topic of the conversation?', options: ['University registration', 'Library services', 'Course selection', 'Exam schedule'], correct: 1 },
            { id: 3, type: 'fill_blank', question: 'Students can borrow up to _______ books at a time.', correct: '10' },
            { id: 4, type: 'multiple_choice', question: 'Where is the computer lab located?', options: ['First floor', 'Second floor', 'Third floor', 'Basement'], correct: 1 },
            { id: 5, type: 'fill_blank', question: 'The fine for late books is _______ per day.', correct: '$1' }
        ]
    }
];

function startListeningTest() {
    const test = LISTENING_TESTS[0];
    state.currentTest = test;
    state.answers = {};
    
    const content = document.getElementById('listening-content');
    content.innerHTML = `
        <div style="background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 35px; margin-bottom: 30px;">
            <h3 style="color: var(--primary); margin-bottom: 20px;"><i class="fas fa-headphones"></i> Audio Player</h3>
            <audio id="listening-audio" controls style="width: 100%;">
                <source src="${test.audio_url}" type="audio/mpeg">
                Brauzeringiz audio qo'llab-quvvatlamaydi
            </audio>
            <p style="color: var(--text-muted); margin-top: 15px; font-size: 0.95rem;">
                ⚠️ Audio faqat bir marta ijro etiladi. Diqqat bilan tinglang!
            </p>
        </div>
        <div class="questions-area" style="max-height: none;">
            <h3>Savollar</h3>
            ${test.questions.map((q, i) => renderQuestion(q, i + 1)).join('')}
            <div class="submit-area">
                <button class="btn btn-primary btn-lg" onclick="submitListeningTest()">
                    <i class="fas fa-check"></i> Testni Yakunlash
                </button>
            </div>
        </div>
    `;
    
    startTimer(30, 'listening-timer');
}

function submitListeningTest() {
    stopTimer();
    
    const test = state.currentTest;
    let correct = 0;
    const results = [];
    
    test.questions.forEach(q => {
        const userAnswer = state.answers[q.id];
        let isCorrect = false;
        
        if (q.type === 'multiple_choice') {
            isCorrect = userAnswer === q.correct;
        } else if (q.type === 'fill_blank') {
            isCorrect = (userAnswer || '').toLowerCase().trim() === q.correct.toLowerCase().trim();
        }
        
        if (isCorrect) correct++;
        results.push({ qId: q.id, userAnswer, correct: q.correct, isCorrect });
    });
    
    const bandScore = calculateBandScore(correct, test.questions.length);
    saveResult('listening', bandScore, correct, test.questions.length);
    showTestResult('Listening', bandScore, correct, test.questions.length, results);
}

// ==================== WRITING ====================
const WRITING_TASKS = {
    task1: {
        title: 'Task 1 - Report',
        question: 'The graph below shows the number of tourists visiting a particular Caribbean island between 2010 and 2017. Summarize the information by selecting and reporting the main features, and make comparisons where relevant.',
        minWords: 150
    },
    task2: {
        title: 'Task 2 - Essay',
        question: 'Some people believe that technology has made our lives more complicated. Others argue that it has simplified our daily routines. Discuss both views and give your own opinion.',
        minWords: 250
    }
};

let currentWritingTask = 'task2';

function selectWritingTask(task) {
    currentWritingTask = task;
    
    document.querySelectorAll('.task-tab').forEach(btn => {
        btn.classList.toggle('active', btn.textContent.toLowerCase().includes(task.slice(-1)));
    });
    
    const taskData = WRITING_TASKS[task];
    document.getElementById('writing-question').innerHTML = `
        <h3>${taskData.title}</h3>
        <p>${taskData.question}</p>
        <p class="word-req">Write at least ${taskData.minWords} words.</p>
    `;
}

function updateWordCount() {
    const text = document.getElementById('writing-answer').value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    document.getElementById('word-count').textContent = words;
}

async function submitWriting() {
    const answer = document.getElementById('writing-answer').value;
    const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;
    const minWords = WRITING_TASKS[currentWritingTask].minWords;
    
    if (wordCount < 50) {
        showToast('Kamida 50 so\'z yozing!', 'error');
        return;
    }
    
    showToast('AI tahlil qilmoqda... 🤖', 'info');
    
    // Get API key from settings
    const settings = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.settings) || '{}');
    const apiKey = settings.gemini_api_key;
    
    let feedback;
    
    if (apiKey) {
        feedback = await analyzeWithAI(answer, 'writing', apiKey);
    }
    
    if (!feedback) {
        feedback = generateLocalWritingFeedback(answer, wordCount, minWords);
    }
    
    saveResult('writing', feedback.band_score, wordCount, minWords);
    showWritingFeedback(feedback);
}

async function analyzeWithAI(text, type, apiKey) {
    const prompt = type === 'writing' 
        ? `You are an expert IELTS Writing examiner. Analyze this response and provide detailed feedback.

Student's Answer:
${text}

Provide your response in this exact JSON format:
{
    "band_score": 6.5,
    "criteria": {
        "task_achievement": 6.5,
        "coherence_cohesion": 6.5,
        "lexical_resource": 6.5,
        "grammar_accuracy": 6.5
    },
    "feedback": "Detailed feedback in Uzbek language with specific examples and suggestions."
}`
        : `You are an expert IELTS Speaking examiner. Analyze this transcript.

Student's Response:
${text}

Provide your response in this exact JSON format:
{
    "band_score": 6.0,
    "criteria": {
        "fluency_coherence": 6.0,
        "lexical_resource": 6.0,
        "grammar_range": 6.0,
        "pronunciation": 6.0
    },
    "feedback": "Detailed feedback in Uzbek language."
}`;

    try {
        const models = ['gemini-1.5-flash', 'gemini-pro'];
        
        for (const model of models) {
            try {
                const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: { temperature: 0.3 }
                    })
                });
                
                const data = await res.json();
                
                if (data.candidates && data.candidates[0]) {
                    const responseText = data.candidates[0].content.parts[0].text;
                    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
                    if (jsonMatch) {
                        return JSON.parse(jsonMatch[0]);
                    }
                }
            } catch (e) {
                console.log(`${model} failed:`, e);
            }
        }
    } catch (e) {
        console.error('AI analysis failed:', e);
    }
    
    return null;
}

function generateLocalWritingFeedback(answer, wordCount, minWords) {
    let score = 5.0;
    
    if (wordCount >= minWords) score = 6.0;
    if (wordCount >= minWords * 1.2) score = 6.5;
    if (wordCount >= minWords * 1.5 && answer.includes('.') && answer.split('.').length > 3) score = 7.0;
    
    return {
        band_score: score,
        word_count: wordCount,
        criteria: {
            task_achievement: score,
            coherence_cohesion: score - 0.5,
            lexical_resource: score,
            grammar_accuracy: score - 0.5
        },
        feedback: `📝 **Tahlil Natijasi**

📊 So'zlar soni: ${wordCount} (talab: ${minWords})
${wordCount >= minWords ? '✅ So\'zlar soni yetarli' : '⚠️ Ko\'proq yozing'}

💡 **Tavsiyalar:**
• Har bir paragrafda bitta asosiy fikr bo'lsin
• Bog'lovchi so'zlardan foydalaning (However, Moreover, Furthermore, In addition)
• Aniq misollar va dalillar keltiring
• Kirish va xulosa qismlari aniq bo'lsin

🎯 **Yaxshilash uchun:**
• Complex sentences ishlatishga harakat qiling
• Turli xil vocabulary ishlatib ko'ring
• Grammatik xatolarni tekshiring

🔑 **To'liq AI tahlil uchun:**
Sozlamalar → Gemini API Key kiriting`
    };
}

function showWritingFeedback(data) {
    const content = document.getElementById('feedback-content');
    
    content.innerHTML = `
        <div class="feedback-score">
            <div class="feedback-ring">${data.band_score}</div>
            <h3>Band Score</h3>
        </div>
        
        ${data.criteria ? `
            <div class="criteria-grid">
                <div class="criteria-item">
                    <div class="name">Task Achievement</div>
                    <div class="score">${data.criteria.task_achievement || '-'}</div>
                </div>
                <div class="criteria-item">
                    <div class="name">Coherence & Cohesion</div>
                    <div class="score">${data.criteria.coherence_cohesion || '-'}</div>
                </div>
                <div class="criteria-item">
                    <div class="name">Lexical Resource</div>
                    <div class="score">${data.criteria.lexical_resource || '-'}</div>
                </div>
                <div class="criteria-item">
                    <div class="name">Grammar Accuracy</div>
                    <div class="score">${data.criteria.grammar_accuracy || '-'}</div>
                </div>
            </div>
        ` : ''}
        
        <h4 style="margin-bottom: 15px;">📋 Batafsil Tahlil</h4>
        <div class="feedback-text">${data.feedback || 'Tahlil mavjud emas'}</div>
    `;
    
    openModal('feedback');
}

// ==================== SPEAKING ====================
const SPEAKING_QUESTIONS = {
    part1: [
        "What is your full name?",
        "Where are you from?",
        "Do you work or study?",
        "What do you like about your hometown?",
        "How do you usually spend your weekends?"
    ],
    part2: [
        "Describe a book that you have read recently. You should say: what the book was about, why you decided to read it, how long it took you to read, and explain what you liked or disliked about the book."
    ],
    part3: [
        "How has technology changed the way people read books?",
        "Do you think traditional books will disappear in the future?"
    ]
};

let currentSpeakingPart = 'part1';
let currentQuestionIndex = 0;

function selectSpeakingPart(part) {
    currentSpeakingPart = part;
    currentQuestionIndex = 0;
    
    document.querySelectorAll('.part-tab').forEach(btn => {
        btn.classList.toggle('active', btn.textContent.toLowerCase().replace(' ', '') === part);
    });
    
    updateSpeakingQuestion();
}

function updateSpeakingQuestion() {
    const questions = SPEAKING_QUESTIONS[currentSpeakingPart];
    const q = questions[currentQuestionIndex % questions.length];
    
    const partNames = { part1: 'Part 1: Introduction', part2: 'Part 2: Long Turn', part3: 'Part 3: Discussion' };
    
    document.getElementById('speaking-question').innerHTML = `
        <h3>${partNames[currentSpeakingPart]}</h3>
        <p id="current-speaking-q">${q}</p>
    `;
    
    document.getElementById('transcript-box').classList.remove('active');
    state.transcript = '';
}

function initSpeechRecognition() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        state.recognition = new SpeechRecognition();
        state.recognition.continuous = true;
        state.recognition.interimResults = true;
        state.recognition.lang = 'en-US';
        
        state.recognition.onresult = (event) => {
            let transcript = '';
            for (let i = 0; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }
            state.transcript = transcript;
            document.getElementById('transcript-text').textContent = transcript;
        };
        
        state.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            stopRecording();
            showToast('Ovoz yozishda xatolik', 'error');
        };
        
        state.recognition.onend = () => {
            if (state.isRecording) {
                state.recognition.start();
            }
        };
    }
}

function toggleRecording() {
    if (state.isRecording) {
        stopRecording();
    } else {
        startRecording();
    }
}

function startRecording() {
    if (!state.recognition) {
        showToast('Brauzeringiz ovoz yozishni qo\'llab-quvvatlamaydi', 'error');
        return;
    }
    
    state.isRecording = true;
    state.transcript = '';
    
    document.getElementById('mic-button').classList.add('recording');
    document.getElementById('mic-status').textContent = '🔴 Yozilmoqda... Bosing to\'xtatish uchun';
    document.getElementById('transcript-box').classList.add('active');
    
    state.recognition.start();
}

function stopRecording() {
    state.isRecording = false;
    
    document.getElementById('mic-button').classList.remove('recording');
    document.getElementById('mic-status').textContent = 'Bosing va gapiring';
    
    if (state.recognition) {
        state.recognition.stop();
    }
}

async function submitSpeaking() {
    if (!state.transcript.trim()) {
        showToast('Avval gapiring!', 'error');
        return;
    }
    
    showToast('AI tahlil qilmoqda... 🤖', 'info');
    
    const settings = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.settings) || '{}');
    const apiKey = settings.gemini_api_key;
    
    let feedback;
    
    if (apiKey) {
        feedback = await analyzeWithAI(state.transcript, 'speaking', apiKey);
    }
    
    if (!feedback) {
        feedback = generateLocalSpeakingFeedback(state.transcript);
    }
    
    saveResult('speaking', feedback.band_score, state.transcript.split(' ').length, 100);
    showSpeakingFeedback(feedback);
    
    // Next question
    currentQuestionIndex++;
    setTimeout(updateSpeakingQuestion, 500);
}

function generateLocalSpeakingFeedback(transcript) {
    const words = transcript.split(' ').length;
    let score = 5.0;
    
    if (words > 30) score = 5.5;
    if (words > 50) score = 6.0;
    if (words > 80) score = 6.5;
    
    return {
        band_score: score,
        criteria: {
            fluency_coherence: score,
            lexical_resource: score - 0.5,
            grammar_range: score,
            pronunciation: score
        },
        feedback: `🎤 **Speaking Tahlili**

📊 So'zlar soni: ${words}

💡 **Tavsiyalar:**
• Aniq va ravon gapiring
• Turli grammatik strukturalardan foydalaning
• Mavzudan chetga chiqmang
• Misollar keltiring

🎯 **Yaxshilash uchun:**
• Linking words ishlatib ko'ring (Well, Actually, I mean)
• Savolga to'liq javob bering
• Natural pauzalar qiling

🔑 **To'liq AI tahlil uchun Gemini API Key kiriting**`
    };
}

function showSpeakingFeedback(data) {
    const content = document.getElementById('feedback-content');
    
    content.innerHTML = `
        <div class="feedback-score">
            <div class="feedback-ring">${data.band_score}</div>
            <h3>Band Score</h3>
        </div>
        
        ${data.criteria ? `
            <div class="criteria-grid">
                <div class="criteria-item">
                    <div class="name">Fluency & Coherence</div>
                    <div class="score">${data.criteria.fluency_coherence || '-'}</div>
                </div>
                <div class="criteria-item">
                    <div class="name">Lexical Resource</div>
                    <div class="score">${data.criteria.lexical_resource || '-'}</div>
                </div>
                <div class="criteria-item">
                    <div class="name">Grammar Range</div>
                    <div class="score">${data.criteria.grammar_range || '-'}</div>
                </div>
                <div class="criteria-item">
                    <div class="name">Pronunciation</div>
                    <div class="score">${data.criteria.pronunciation || '-'}</div>
                </div>
            </div>
        ` : ''}
        
        <h4 style="margin-bottom: 15px;">📋 Batafsil Tahlil</h4>
        <div class="feedback-text">${data.feedback || 'Tahlil mavjud emas'}</div>
    `;
    
    openModal('feedback');
}

// ==================== RESULTS ====================
function saveResult(type, bandScore, correct, total) {
    const results = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.results) || '[]');
    
    results.unshift({
        id: Date.now(),
        type,
        band_score: bandScore,
        correct,
        total,
        date: new Date().toISOString()
    });
    
    // Keep only last 100 results
    if (results.length > 100) results.splice(100);
    
    localStorage.setItem(CONFIG.STORAGE_KEYS.results, JSON.stringify(results));
}

function loadResults() {
    const results = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.results) || '[]');
    
    // Calculate averages by type
    const byType = { reading: [], listening: [], writing: [], speaking: [] };
    results.forEach(r => {
        if (byType[r.type]) byType[r.type].push(r.band_score);
    });
    
    const avg = (arr) => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : '-';
    
    // Update scores
    document.getElementById('reading-score').textContent = avg(byType.reading);
    document.getElementById('listening-score').textContent = avg(byType.listening);
    document.getElementById('writing-score').textContent = avg(byType.writing);
    document.getElementById('speaking-score').textContent = avg(byType.speaking);
    
    // Update bars
    ['reading', 'listening', 'writing', 'speaking'].forEach(type => {
        const score = parseFloat(avg(byType[type])) || 0;
        const bar = document.getElementById(`${type}-bar`);
        if (bar) bar.style.width = `${(score / 9) * 100}%`;
    });
    
    // Overall
    const allScores = [...byType.reading, ...byType.listening, ...byType.writing, ...byType.speaking];
    document.getElementById('overall-band').textContent = avg(allScores);
    
    // History
    const historyList = document.getElementById('history-list');
    if (historyList) {
        historyList.innerHTML = results.slice(0, 10).map(r => `
            <div class="history-item">
                <div class="history-info">
                    <h4>${r.type.charAt(0).toUpperCase() + r.type.slice(1)} Test</h4>
                    <span>${new Date(r.date).toLocaleDateString('uz-UZ')}</span>
                </div>
                <div class="history-score">${r.band_score}</div>
            </div>
        `).join('') || '<p style="color: var(--text-muted); text-align: center; padding: 30px;">Hali natijalar yo\'q</p>';
    }
}

function showTestResult(type, bandScore, correct, total, details) {
    const content = document.getElementById('feedback-content');
    
    content.innerHTML = `
        <div class="feedback-score">
            <div class="feedback-ring">${bandScore}</div>
            <h3>${type} Band Score</h3>
        </div>
        
        <div style="display: flex; justify-content: center; gap: 50px; margin: 30px 0;">
            <div style="text-align: center;">
                <div style="font-size: 2.5rem; font-weight: 800; color: var(--success);">${correct}</div>
                <div style="color: var(--text-muted);">To'g'ri</div>
            </div>
            <div style="text-align: center;">
                <div style="font-size: 2.5rem; font-weight: 800; color: var(--danger);">${total - correct}</div>
                <div style="color: var(--text-muted);">Noto'g'ri</div>
            </div>
            <div style="text-align: center;">
                <div style="font-size: 2.5rem; font-weight: 800;">${Math.round((correct/total)*100)}%</div>
                <div style="color: var(--text-muted);">Foiz</div>
            </div>
        </div>
        
        <h4 style="margin-bottom: 15px;">📋 Batafsil Natijalar</h4>
        <div style="max-height: 300px; overflow-y: auto;">
            ${details.map((d, i) => `
                <div style="display: flex; align-items: center; gap: 15px; padding: 15px; background: var(--bg); border-radius: var(--radius); margin-bottom: 10px;">
                    <span style="width: 35px; height: 35px; background: ${d.isCorrect ? 'var(--success)' : 'var(--danger)'}; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                        <i class="fas fa-${d.isCorrect ? 'check' : 'times'}"></i>
                    </span>
                    <div style="flex: 1;">
                        <div style="font-weight: 600;">Savol ${i + 1}</div>
                        <div style="color: var(--text-muted); font-size: 0.9rem;">
                            Sizning javob: ${d.userAnswer ?? '-'} | To'g'ri: ${d.correct}
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    
    openModal('feedback');
    loadResults();
}

// ==================== TIMER ====================
function startTimer(minutes, elementId) {
    state.timeLeft = minutes * 60;
    const timerEl = document.getElementById(elementId);
    
    updateTimerDisplay(timerEl);
    
    state.timer = setInterval(() => {
        state.timeLeft--;
        updateTimerDisplay(timerEl);
        
        if (state.timeLeft <= 300) timerEl.classList.add('warning');
        if (state.timeLeft <= 60) timerEl.classList.add('danger');
        
        if (state.timeLeft <= 0) {
            stopTimer();
            showToast('⏰ Vaqt tugadi!', 'error');
        }
    }, 1000);
}

function updateTimerDisplay(el) {
    const mins = Math.floor(state.timeLeft / 60);
    const secs = state.timeLeft % 60;
    el.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function stopTimer() {
    if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
    }
}

// ==================== AI CHAT ====================
function toggleAiChat() {
    document.getElementById('ai-chat').classList.toggle('active');
}

async function sendAiMessage() {
    const input = document.getElementById('ai-input');
    const message = input.value.trim();
    
    if (!message) return;
    
    addAiMessage(message, 'user');
    input.value = '';
    
    addAiMessage('Javob yozilmoqda... ⏳', 'bot', true);
    
    const settings = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.settings) || '{}');
    const apiKey = settings.gemini_api_key;
    
    let response;
    
    if (apiKey) {
        try {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: `You are an IELTS tutor. Answer in Uzbek. Question: ${message}` }] }]
                })
            });
            
            const data = await res.json();
            if (data.candidates && data.candidates[0]) {
                response = data.candidates[0].content.parts[0].text;
            }
        } catch (e) {
            console.error('AI chat error:', e);
        }
    }
    
    if (!response) {
        response = getLocalAiResponse(message);
    }
    
    document.querySelector('.ai-msg.bot:last-child')?.remove();
    addAiMessage(response, 'bot');
}

function addAiMessage(text, role, loading = false) {
    const container = document.getElementById('ai-messages');
    const div = document.createElement('div');
    div.className = `ai-msg ${role}`;
    div.textContent = text;
    if (loading) div.style.opacity = '0.7';
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

function getLocalAiResponse(message) {
    const msg = message.toLowerCase();
    
    if (msg.includes('salom') || msg.includes('hello')) {
        return 'Salom! 👋 IELTS bo\'yicha qanday yordam bera olaman?';
    }
    if (msg.includes('writing')) {
        return '✍️ Writing bo\'limida Task 1 (150 so\'z) va Task 2 (250 so\'z) bor. Task 2 uchun: Introduction, Body 1, Body 2, Conclusion tuzilishini saqlang. Har bir paragrafda bitta asosiy fikr bo\'lsin.';
    }
    if (msg.includes('speaking')) {
        return '🎤 Speaking 3 qismdan iborat: Part 1 - oddiy savollar (4-5 min), Part 2 - 2 daqiqa gapirish, Part 3 - chuqur muhokama. Har doim misollar keltiring va natural gapiring!';
    }
    if (msg.includes('reading')) {
        return '📚 Reading uchun: 1) Avval savollarni o\'qing, 2) Kalit so\'zlarni toping, 3) Skimming va scanning texnikalarini ishlating. Vaqtni to\'g\'ri taqsimlang - har bir passage uchun 20 daqiqa.';
    }
    if (msg.includes('listening')) {
        return '🎧 Listening uchun: 1) Oldindan savollarni o\'qing, 2) Kalit so\'zlarga e\'tibor bering, 3) Audio bir marta ijro etiladi - diqqatli bo\'ling!';
    }
    if (msg.includes('band') || msg.includes('ball')) {
        return '📊 IELTS band score 1-9 gacha. 6.0 - yetarli, 6.5 - yaxshi, 7.0 - juda yaxshi, 7.5+ - a\'lo. Ko\'p universitetlar 6.5-7.0 talab qiladi.';
    }
    
    return 'IELTS haqida savol bering - Reading, Writing, Listening yoki Speaking bo\'yicha yordam beraman! 📚';
}

// ==================== UTILITIES ====================
function calculateBandScore(correct, total) {
    const percentage = (correct / total) * 100;
    
    if (percentage >= 90) return 9.0;
    if (percentage >= 85) return 8.5;
    if (percentage >= 80) return 8.0;
    if (percentage >= 75) return 7.5;
    if (percentage >= 70) return 7.0;
    if (percentage >= 65) return 6.5;
    if (percentage >= 60) return 6.0;
    if (percentage >= 55) return 5.5;
    if (percentage >= 50) return 5.0;
    if (percentage >= 45) return 4.5;
    if (percentage >= 40) return 4.0;
    return 3.5;
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast active ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('active');
    }, 3500);
}

// ==================== SETTINGS (for API key) ====================
// Add settings modal to page dynamically
document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay" id="settings-modal">
        <div class="modal">
            <button class="modal-close" onclick="closeModal('settings')">&times;</button>
            <h2>⚙️ Sozlamalar</h2>
            <div class="form-group">
                <label>Gemini API Key</label>
                <input type="password" id="settings-api-key" class="input" placeholder="AIzaSy...">
                <p style="color: var(--text-muted); font-size: 0.85rem; margin-top: 8px;">
                    <a href="https://aistudio.google.com/app/apikey" target="_blank" style="color: var(--primary);">Google AI Studio</a> dan bepul oling
                </p>
            </div>
            <button class="btn btn-primary btn-block" onclick="saveSettings()">
                <i class="fas fa-save"></i> Saqlash
            </button>
            <button class="btn btn-secondary btn-block" style="margin-top: 10px;" onclick="testApiKey()">
                <i class="fas fa-vial"></i> API Key ni Test Qilish
            </button>
        </div>
    </div>
`);

// Add settings button to nav
document.querySelector('.nav-links').insertAdjacentHTML('beforeend', `
    <a href="#" onclick="openModal('settings')" class="nav-link"><i class="fas fa-cog"></i></a>
`);

function saveSettings() {
    const apiKey = document.getElementById('settings-api-key').value;
    const settings = { gemini_api_key: apiKey };
    localStorage.setItem(CONFIG.STORAGE_KEYS.settings, JSON.stringify(settings));
    showToast('Sozlamalar saqlandi! ✅', 'success');
    closeModal('settings');
}

async function testApiKey() {
    const apiKey = document.getElementById('settings-api-key').value;
    
    if (!apiKey) {
        showToast('API Key kiriting!', 'error');
        return;
    }
    
    showToast('Tekshirilmoqda... ⏳', 'info');
    
    try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: 'Say hello' }] }]
            })
        });
        
        const data = await res.json();
        
        if (data.candidates) {
            showToast('API Key ishlayapti! ✅', 'success');
        } else {
            showToast('API Key noto\'g\'ri: ' + (data.error?.message || 'Xatolik'), 'error');
        }
    } catch (e) {
        showToast('Xatolik: ' + e.message, 'error');
    }
}

// Load saved API key
const savedSettings = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.settings) || '{}');
if (savedSettings.gemini_api_key) {
    document.getElementById('settings-api-key').value = savedSettings.gemini_api_key;
}
