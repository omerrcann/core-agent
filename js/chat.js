import { STATE, saveDataToStorage } from './state.js';
import { streamResponseFromOllama } from './ollama.js';

export function createNewChat() {
    const newId = `SESSION_${String(Object.keys(STATE.sessions).length + 1).padStart(3, '0')}`;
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

    await streamResponseFromOllama(text, aiMessageId, currentSession, saveDataToStorage);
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
        let bodyContent = msg.text;

        if (!isUser && msg.text) {
            bodyContent = marked.parse(msg.text);
            bodyContent = bodyContent.replace(/<pre><code class="language-(.*?)">([\s\S]*?)<\/code><\/pre>/g, (match, lang, code) => {
                const doc = new DOMParser().parseFromString(code, 'text/html');
                const decodedCode = doc.documentElement.textContent;
                return `
                    <div class="code-block-wrapper">
                        <div class="code-block-header">
                            <span class="code-lang">${lang.toUpperCase()}</span>
                            <button class="copy-code-btn" onclick="copyCodeSnippet(this)">COPY</button>
                        </div>
                        <pre><code>${decodedCode}</code></pre>
                    </div>
                `;
            });
        } else if (!isUser && !msg.text) {
            bodyContent = `PROCESSING REQUEST...<br>MODEL: ${STATE.selectedModel}<br>STATUS: GENERATING<span class="blinking-cursor"></span>`;
        }

        html += `
            <div class="chat-message ${isUser ? 'user' : 'ai'}" ${msg.id ? `id="${msg.id}"` : ''}>
                <div class="message-header">
                    <span class="message-sender">${senderLabel}</span>
                    <span class="message-time">${msg.time}</span>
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

export function updateTokenCount(text) {
    const estimatedTokens = Math.round(text.length / 4);
    STATE.tokenCount += estimatedTokens;
    document.getElementById('sys-panel-tokens').textContent = STATE.tokenCount.toLocaleString();
    document.getElementById('sys-panel-context').textContent = `${Math.min(STATE.tokenCount, STATE.contextLength).toLocaleString()} / ${STATE.contextLength.toLocaleString()}`;
}