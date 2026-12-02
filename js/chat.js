import { STATE, saveDataToStorage } from './state.js';
import { streamResponseFromOllama } from './ollama.js';
import { escapeHtml, renderMarkdown } from './render.js';

export function createNewChat() {
    // Numara "oturum adedi + 1" değil "en büyük numara + 1": bir oturum silindikten sonra
    // yeni oturumun var olan bir oturumla aynı numarayı alıp onun üzerine yazmasını önler.
    const maxNo = Object.keys(STATE.sessions)
        .map(id => parseInt(id.replace('SESSION_', ''), 10))
        .filter(n => !Number.isNaN(n))
        .reduce((a, b) => Math.max(a, b), 0);
    const newId = `SESSION_${String(maxNo + 1).padStart(3, '0')}`;
    STATE.currentSessionId = newId;
    STATE.sessions[newId] = {
        title: 'New Session',
        messages: []
    };

    renderChatMessages();
    saveDataToStorage();
}

export function clearCurrentChat() {
    if (STATE.sessions[STATE.currentSessionId]) {
        STATE.sessions[STATE.currentSessionId].messages = [];
        renderChatMessages();
        saveDataToStorage();
    }
}

export async function handleSendMessage() {
    const inputEl = document.getElementById('chat-input');
    const text = inputEl.value.trim();
    if (!text) return;
    // Cevap gelirken yeni istek gönderilirse Ollama onu sıraya koyar ve her şey daha da yavaşlar.
    if (STATE.isGenerating) return;

    if (!STATE.sessions[STATE.currentSessionId]) {
        STATE.sessions[STATE.currentSessionId] = { title: text.slice(0, 30), messages: [] };
    } else if (STATE.sessions[STATE.currentSessionId].messages.length === 0) {
        STATE.sessions[STATE.currentSessionId].title = text.slice(0, 30);
    }

    const currentSession = STATE.sessions[STATE.currentSessionId];

    const userMessage = {
        sender: 'user',
        text: text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };

    currentSession.messages.push(userMessage);
    inputEl.value = '';
    inputEl.style.height = 'auto';

    renderChatMessages();
    scrollToBottom();

    const aiMessageId = 'ai_msg_' + Date.now();
    const aiMessage = {
        sender: 'ai',
        id: aiMessageId,
        text: '',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
    currentSession.messages.push(aiMessage);
    renderChatMessages();
    scrollToBottom();

    const sendBtn = document.getElementById('send-btn');
    STATE.isGenerating = true;
    if (sendBtn) sendBtn.disabled = true;
    try {
        await streamResponseFromOllama(text, aiMessageId, currentSession, saveDataToStorage);
        STATE.modelReady = true;
    } finally {
        STATE.isGenerating = false;
        if (sendBtn) sendBtn.disabled = false;
    }
}

export function renderChatMessages() {
    const container = document.getElementById('chat-messages-container');
    const session = STATE.sessions[STATE.currentSessionId];

    document.getElementById('current-session-id').textContent = STATE.currentSessionId;

    if (!session || session.messages.length === 0) {
        container.innerHTML = `
            <div id="empty-state" class="empty-state">
                <div class="empty-banner">
                    <h1>>> CORE AGENT</h1>
                    <p class="empty-sub">PERSONAL ARTIFICIAL INTELLIGENCE SYSTEM</p>
                    <div class="system-status-line">SYSTEM STATUS: <span class="status-online">ONLINE</span></div>
                </div>
                <div class="prompt-grid-title">> How can I assist you?</div>
                <div class="prompt-grid">
                    <button class="prompt-card" data-prompt="Analyze my code and find optimization opportunities.">> Analyze my code</button>
                    <button class="prompt-card" data-prompt="Explain this complex topic step by step in detail.">> Explain this topic</button>
                    <button class="prompt-card" data-prompt="Plan my day efficiently with structured task priorities.">> Plan my day</button>
                    <button class="prompt-card" data-prompt="Analyze my loaded files and summarize key metrics.">> Analyze my files</button>
                    <button class="prompt-card" data-prompt="Help me architect my ongoing software project.">> Help me with my project</button>
                </div>
            </div>
        `;
        return;
    }

    let html = '';
    session.messages.forEach(msg => {
        const isUser = msg.sender === 'user';
        const senderLabel = isUser ? '>> USER' : '>> CORE AGENT';
        let bodyContent;

        if (isUser) {
            bodyContent = escapeHtml(msg.text).replace(/\n/g, '<br>');
        } else if (msg.text) {
            bodyContent = renderMarkdown(msg.text);
        } else {
            bodyContent = `PROCESSING REQUEST...<br>MODEL: ${escapeHtml(STATE.selectedModel)}<br>STATUS: GENERATING<span class="blinking-cursor"></span>`;
        }

        html += `
            <div class="chat-message ${isUser ? 'user' : 'ai'}" ${msg.id ? `id="${msg.id}"` : ''}>
                <div class="message-header">
                    <span class="message-sender">${senderLabel}</span>
                    <span class="message-time">${escapeHtml(msg.time)}</span>
                </div>
                <div class="message-body">${bodyContent}</div>
            </div>
        `;
    });

    container.innerHTML = html;
    scrollToBottom();
}

export function scrollToBottom() {
    const container = document.getElementById('chat-messages-container');
    container.scrollTop = container.scrollHeight;
}

// Tahmini token sayısı (~4 karakter = 1 token). Eskiden her akış parçasında cevabın tamamı
// yeniden toplama ekleniyordu ve sayı katlanarak şişiyordu; artık oturumdaki tüm mesajlar
// baştan sayılıyor.
export function updateTokenCount(session) {
    const chars = (session?.messages || []).reduce((sum, m) => sum + (m.text || '').length, 0);
    STATE.tokenCount = Math.round(chars / 4);
    document.getElementById('sys-panel-tokens').textContent = STATE.tokenCount.toLocaleString();
    document.getElementById('sys-panel-context').textContent = `${Math.min(STATE.tokenCount, STATE.contextLength).toLocaleString()} / ${STATE.contextLength.toLocaleString()}`;
}