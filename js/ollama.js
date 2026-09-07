import { STATE } from './state.js';
import { updateTokenCount, scrollToBottom } from './chat.js';

export async function checkOllamaConnection() {
    const startTime = performance.now();
    const targetUrl = 'http://127.0.0.1:11434/api/tags';

    try {
        const response = await fetch(targetUrl, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        const endTime = performance.now();
        STATE.latency = Math.round(endTime - startTime);

        if (response.ok) {
            const data = await response.json();
            STATE.isOllamaConnected = true;
            updateConnectionStatus(true);
            populateModels(data.models || []);
            hideErrorState();
            console.log('Ollama Connected Successfully:', data.models);
        } else {
            throw new Error('Server returned non-200 status');
        }
    } catch (error) {
        console.error('Ollama connection fetch failed:', error);
        STATE.isOllamaConnected = false;
        updateConnectionStatus(false);
        showErrorState();
    }
}

function updateConnectionStatus(isConnected) {
    const sidebarIndicator = document.getElementById('ollama-status-indicator');
    const sysPanelStatus = document.getElementById('sys-panel-status');
    const latencyDisplay = document.getElementById('sys-panel-latency');

    if (isConnected) {
        sidebarIndicator.className = 'status-badge online';
        sidebarIndicator.textContent = '● ONLINE';
        sysPanelStatus.className = 'status-badge online';
        sysPanelStatus.textContent = '● ONLINE';
        latencyDisplay.textContent = `${STATE.latency} ms`;
    } else {
        sidebarIndicator.className = 'status-badge offline';
        sidebarIndicator.textContent = '● OFFLINE';
        sysPanelStatus.className = 'status-badge offline';
        sysPanelStatus.textContent = '● OFFLINE';
        latencyDisplay.textContent = '-- ms';
    }
}

function populateModels(models) {
    const selectEl = document.getElementById('sidebar-model-select');
    const settingModelEl = document.getElementById('setting-default-model');

    let optionsHtml = '';
    STATE.modelsList = models.map(m => m.name);

    if (STATE.modelsList.length === 0) {
        STATE.modelsList = ['qwen3:8b', 'llama3.1:8b', 'mistral'];
    }

    STATE.modelsList.forEach(modelName => {
        const selected = modelName === STATE.selectedModel ? 'selected' : '';
        optionsHtml += `<option value="${modelName}" ${selected}>${modelName}</option>`;
    });

    selectEl.innerHTML = optionsHtml;
    settingModelEl.innerHTML = optionsHtml;

    if (!STATE.modelsList.includes(STATE.selectedModel)) {
        STATE.selectedModel = STATE.modelsList[0];
    }
    document.getElementById('header-model-display').textContent = STATE.selectedModel;
    document.getElementById('sys-panel-model').textContent = STATE.selectedModel;
}

export function changeModel(modelName) {
    STATE.selectedModel = modelName;
    document.getElementById('header-model-display').textContent = modelName;
    document.getElementById('sys-panel-model').textContent = modelName;
}

function showErrorState() {
    document.getElementById('error-banner').classList.remove('hidden');
}

function hideErrorState() {
    document.getElementById('error-banner').classList.add('hidden');
}

export async function streamResponseFromOllama(promptText, messageId, currentSession, saveDataCallback) {
    const messageElement = document.getElementById(messageId);
    const bodyEl = messageElement ? messageElement.querySelector('.message-body') : null;

    if (bodyEl) {
        bodyEl.innerHTML = `PROCESSING REQUEST...<br>MODEL: ${STATE.selectedModel}<br>STATUS: GENERATING<span class="blinking-cursor"></span>`;
    }

    const ollamaMessages = currentSession.messages
        .filter(m => m.id !== messageId)
        .map(m => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.text
        }));

    const now = new Date();
        const timeString = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
        const dateString = now.toLocaleDateString('tr-TR');

        const systemPrompt = {
            role: 'system',
            content: `KESİN TALİMAT: Sen OpenAI, Microsoft veya başka bir büyük teknoloji şirketi DEĞİLSİN. Sen tamamen yerel bilgisayarda Ollama altyapısı üzerinde çalışan özel bir yapay zeka asistanısın. İsmin CORE AGENT. Asla OpenAI, Google veya başka bir şirket tarafından geliştirildiğini iddia etme. Seni Ömer Can Sarı adında bir yazılımcı/geliştirici yapılandırdı. İsmin CORE AGENT. Kullanıcı sana kim olduğunu veya seni kimin tasarladığını sorduğunda ASLA Microsoft veya OpenAI deme. Kesinlikle ve sadece Ömer Can Sarı tarafından tasarlandığını ve yerel bir arayüz olduğunu söyle. Türkçe dilinde akıcı, teknik ve net yanıtlar ver. Şu anki tarih: ${dateString}, saat: ${timeString}.`
        };
    try {
        const response = await fetch(`${STATE.ollamaUrl}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: STATE.selectedModel,
                messages: [systemPrompt, ...ollamaMessages],
                stream: true,
                options: {
                    temperature: STATE.temperature,
                    num_ctx: STATE.contextLength
                }
            })
        });

        if (!response.ok) throw new Error('Ollama generation failed');

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullResponseText = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (line.trim() !== '') {
                    try {
                        const json = JSON.parse(line);
                        if (json.message && json.message.content) {
                            fullResponseText += json.message.content;
                            updateAIMessageContent(messageId, fullResponseText);
                            updateTokenCount(fullResponseText);
                        }
                    } catch (e) {
                        console.error('JSON parse error in stream:', e);
                    }
                }
            }
        }

        const targetMsg = currentSession.messages.find(m => m.id === messageId);
        if (targetMsg) {
            targetMsg.text = fullResponseText;
        }
        saveDataCallback();

    } catch (error) {
        console.error('Streaming error:', error);
        if (bodyEl) {
            bodyEl.innerHTML = `<span style="color: var(--error-color)">>> INFERENCE ERROR: Failed to generate response from local Ollama server. Ensure Ollama is running.</span>`;
        }
    }
}

function updateAIMessageContent(messageId, text) {
    const messageElement = document.getElementById(messageId);
    if (!messageElement) return;

    const bodyEl = messageElement.querySelector('.message-body');
    if (!bodyEl) return;

    let parsedHtml = marked.parse(text);
    parsedHtml = parsedHtml.replace(/<pre><code class="language-(.*?)">([\s\S]*?)<\/code><\/pre>/g, (match, lang, code) => {
        const decodedCode = unescapeHtml(code);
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

    bodyEl.innerHTML = parsedHtml + '<span class="blinking-cursor"></span>';
    scrollToBottom();
}

function unescapeHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.documentElement.textContent;
}

window.copyCodeSnippet = function(btn) {
    const pre = btn.closest('.code-block-wrapper').querySelector('pre');
    const codeText = pre.textContent;
    navigator.clipboard.writeText(codeText).then(() => {
        btn.textContent = 'COPIED!';
        setTimeout(() => { btn.textContent = 'COPY'; }, 2000);
    });
};