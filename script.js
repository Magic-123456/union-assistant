// 全局变量
let knowledgeBase = [];
let currentUtterance = null;
let isSpeaking = false;
let mouthInterval = null;

// 页面加载完成后执行
window.onload = function() {
    loadKnowledgeBase();
    initSpeech();
    generateQRCode();
};

// 1. 加载 knowledge.json
function loadKnowledgeBase() {
    fetch('knowledge.json')
        .then(response => response.json())
        .then(data => {
            knowledgeBase = data;
            console.log('知识库加载成功', knowledgeBase);
        })
        .catch(error => {
            console.error('知识库加载失败', error);
            // 降级：使用内置默认几条
            knowledgeBase = [
                { keywords: ["你好"], answer: "您好！我是工会小助手。" },
                { keywords: ["帮助"], answer: "您可以问入会流程、权益保障、困难帮扶等。" }
            ];
        });
}

// 2. 匹配答案（简单关键词匹配）
function matchAnswer(question) {
    if (!question) return "请您再说一遍好吗？";
    let bestScore = 0;
    let bestAnswer = "抱歉，我暂时不太明白。请试试问“入会流程”或“权益保障”，也可以扫描二维码联系人工客服。";
    for (let item of knowledgeBase) {
        let score = 0;
        for (let kw of item.keywords) {
            if (question.includes(kw)) {
                score += 1;
            }
        }
        if (score > bestScore) {
            bestScore = score;
            bestAnswer = item.answer;
        }
    }
    // 如果匹配不到，返回通用回复
    if (bestScore === 0) {
        return "您的问题我会记录反馈。您也可以扫底部二维码提交详细诉求，工作人员会联系您。";
    }
    return bestAnswer;
}

// 3. 显示消息到对话框 + 语音播报 + 数字人口型动画
function addMessage(text, isUser) {
    const chatLog = document.getElementById('chatLog');
    const div = document.createElement('div');
    div.className = `message ${isUser ? 'user' : 'bot'}`;
    div.innerText = text;
    chatLog.appendChild(div);
    chatLog.scrollTop = chatLog.scrollHeight;
    // 如果是机器人回复，进行语音播报和口型动画
    if (!isUser) {
        speakText(text);
    }
}

// 语音播报（Web Speech API）
function speakText(text) {
    if (currentUtterance) {
        window.speechSynthesis.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.9;
    utterance.onstart = () => {
        isSpeaking = true;
        startMouthAnimation();
    };
    utterance.onend = () => {
        isSpeaking = false;
        stopMouthAnimation();
    };
    utterance.onerror = () => {
        isSpeaking = false;
        stopMouthAnimation();
    };
    window.speechSynthesis.speak(utterance);
    currentUtterance = utterance;
}

// 数字人嘴部动画（开合）
function startMouthAnimation() {
    const mouth = document.getElementById('mouth');
    if (!mouth) return;
    let open = false;
    if (mouthInterval) clearInterval(mouthInterval);
    mouthInterval = setInterval(() => {
        if (open) {
            mouth.style.height = '4px';
            mouth.style.backgroundColor = '#b96f0f';
        } else {
            mouth.style.height = '12px';
            mouth.style.backgroundColor = '#e67e22';
        }
        open = !open;
    }, 150);
}

function stopMouthAnimation() {
    if (mouthInterval) {
        clearInterval(mouthInterval);
        mouthInterval = null;
    }
    const mouth = document.getElementById('mouth');
    if (mouth) {
        mouth.style.height = '6px';
        mouth.style.backgroundColor = '#b96f0f';
    }
}

// 4. 用户提问（文字）
function ask() {
    const input = document.getElementById('userInput');
    const question = input.value.trim();
    if (!question) return;
    addMessage(question, true);
    input.value = '';
    // 获取答案
    const answer = matchAnswer(question);
    // 显示机器人回复（并自动语音）
    addMessage(answer, false);
}

// 暴露给全局（供按钮调用）
window.ask = ask;

// 快捷按钮专用
window.askQuestion = function(topic) {
    document.getElementById('userInput').value = topic;
    ask();
};

// 5. 语音识别
function initSpeech() {
    const voiceBtn = document.getElementById('voiceBtn');
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        voiceBtn.disabled = true;
        voiceBtn.innerText = '不支持语音';
        return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'zh-CN';
    recognition.continuous = false;
    recognition.interimResults = false;

    voiceBtn.addEventListener('click', () => {
        voiceBtn.innerText = '🎤 聆听中...';
        recognition.start();
    });

    recognition.onresult = (event) => {
        const last = event.results.length - 1;
        const text = event.results[last][0].transcript;
        document.getElementById('userInput').value = text;
        voiceBtn.innerText = '🎤 语音';
        ask();  // 自动发送
    };

    recognition.onerror = (event) => {
        console.error('语音识别错误', event);
        voiceBtn.innerText = '🎤 重试';
        addMessage('语音识别失败，请手动输入', false);
    };

    recognition.onend = () => {
        voiceBtn.innerText = '🎤 语音';
    };
}

// 6. 生成申诉/入会二维码（链接到腾讯问卷）
function generateQRCode() {
    // 这里使用腾讯问卷免费版（你需要提前创建两个问卷）
    // 示例链接（请替换成你自己的）：
    const applyUrl = "https://www.wjx.top/vm/OmuZIxw.aspx#";   // 入会申请表链接
    const feedbackUrl = "https://wj.qq.com/s2/xxxxx/feedback"; // 申诉反馈链接
    // 为了演示，用一个组合页面或者简单提示；建议制作一个引导页二维码
    // 简单起见，我们生成一个汇总二维码（指向一个文档说明）
    const qrContainer = document.getElementById('qrcode');
    if (typeof QRCode !== 'undefined') {
        new QRCode(qrContainer, {
            text: "https://docs.qq.com/form/page/xxxx", // 替换为你的表单链接
            width: 120,
            height: 120
        });
    } else {
        qrContainer.innerText = "请手动扫参赛报名表内的二维码";
    }
}

// 申诉反馈按钮触发表单（新窗口打开）
window.openFeedback = function() {
    const feedbackUrl = "https://wj.qq.com/s2/xxxxx/feedback"; // 替换成真实申诉链接
    window.open(feedbackUrl, '_blank');
    addMessage("请在新打开的页面中填写您的诉求，我们会尽快处理。", false);
};

// 也可以单独打开入会申请
window.openApply = function() {
    const applyUrl = "https://wj.qq.com/s2/xxxxx/apply";
    window.open(applyUrl, '_blank');
};