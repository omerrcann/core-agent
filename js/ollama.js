import { STATE } from './state.js';
import { updateTokenCount, scrollToBottom } from './chat.js';
import { escapeHtml, renderMarkdown } from './render.js';

export async function checkOllamaConnection() {
    const startTime = performance.now();
    // Ayarlardan girilen adres kullanılır (eskiden 127.0.0.1 sabit yazılıydı)
    const targetUrl = `${STATE.ollamaUrl.replace(/\/+$/, '')}/api/tags`;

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
            warmUpModel();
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
        optionsHtml += `<option value="${escapeHtml(modelName)}" ${selected}>${escapeHtml(modelName)}</option>`;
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
    warmUpModel();
    document.getElementById('header-model-display').textContent = modelName;
    document.getElementById('sys-panel-model').textContent = modelName;
}

function showErrorState() {
    document.getElementById('error-banner').classList.remove('hidden');
}

function hideErrorState() {
    document.getElementById('error-banner').classList.add('hidden');
}

// Kullanıcının "Hafıza" ekranında kaydettiği bilgiler sistem mesajına eklenir.
function memoryBlock() {
    if (!STATE.memory.length) return '';
    const lines = STATE.memory.map(m => `- [${m.category}] ${m.text}`).join('\n');
    return `\n\nKullanıcı hakkında bilinenler (yanıtlarını buna göre uyarla):\n${lines}`;
}

// Modeli kullanıcı daha yazarken arka planda belleğe yükler. Boş bir istek Ollama'ya
// "modeli yükle ve keep_alive süresince tut" demektir. num_ctx, sohbet istekleriyle aynı
// olmalı; farklı olursa Ollama modeli yeniden yükler.
export async function warmUpModel() {
    STATE.modelReady = false;
    const model = STATE.selectedModel;
    try {
        const res = await fetch(`${STATE.ollamaUrl.replace(/\/+$/, '')}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model, keep_alive: STATE.keepAlive, options: { num_ctx: STATE.contextLength } })
        });
        if (res.ok && model === STATE.selectedModel) STATE.modelReady = true;
    } catch (e) {
        console.warn('Model warm-up failed:', e);
    }
}

export async function streamResponseFromOllama(promptText, messageId, currentSession, saveDataCallback) {
    const messageElement = document.getElementById(messageId);
    const bodyEl = messageElement ? messageElement.querySelector('.message-body') : null;

    if (bodyEl) {
        const status = STATE.modelReady
            ? 'GENERATING'
            : 'MODEL YÜKLENİYOR (ilk açılışta 1 dakikayı bulabilir, lütfen tekrar göndermeyin)';
        bodyEl.innerHTML = `PROCESSING REQUEST...<br>MODEL: ${escapeHtml(STATE.selectedModel)}<br>STATUS: ${status}<span class="blinking-cursor"></span>`;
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
            content: `KESİN TALİMAT: Sen OpenAI, Microsoft veya başka bir büyük teknoloji şirketi DEĞİLSİN. Sen tamamen yerel bilgisayarda Ollama altyapısı üzerinde çalışan özel bir yapay zeka asistanısın. İsmin CORE AGENT. Asla OpenAI, Google veya başka bir şirket tarafından geliştirildiğini iddia etme. Seni Ömer Can Sarı adında bir yazılımcı/geliştirici yapılandırdı. İsmin CORE AGENT. Kullanıcı sana kim olduğunu veya seni kimin tasarladığını sorduğunda ASLA Microsoft veya OpenAI deme. Kesinlikle ve sadece Ömer Can Sarı tarafından tasarlandığını ve yerel bir arayüz olduğunu söyle. Türkçe dilinde akıcı, teknik ve net yanıtlar ver. Şu anki tarih: ${dateString}, saat: ${timeString}.${memoryBlock()}`
        };
    try {
        const response = await fetch(`${STATE.ollamaUrl}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: STATE.selectedModel,
                messages: [systemPrompt, ...ollamaMessages],
                stream: true,
                keep_alive: STATE.keepAlive,
                options: {
                    temperature: STATE.temperature,
                    num_ctx: STATE.contextLength
                }
            })
        });

        if (!response.ok) throw new Error('Ollama generation failed');

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        const targetMsg = currentSession.messages.find(m => m.id === messageId);
        let fullResponseText = '';
        // Ağdan gelen bir parça bir JSON satırının ortasında bitebilir. Tamamlanmamış son
        // satırı tamponda tutup bir sonraki parçayla birleştiriyoruz.
        let buffer = '';

        const handleLine = (line) => {
            if (line.trim() === '') return;
            try {
                const json = JSON.parse(line);
                if (json.message && json.message.content) {
                    fullResponseText += json.message.content;
                    if (targetMsg) targetMsg.text = fullResponseText;
                    updateAIMessageContent(messageId, fullResponseText);
                    updateTokenCount(currentSession);
                }
            } catch (e) {
                console.error('JSON parse error in stream:', e);
            }
        };

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop();  // son eleman yarım kalmış olabilir
            lines.forEach(handleLine);
        }
        buffer += decoder.decode();
        handleLine(buffer);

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

    bodyEl.innerHTML = renderMarkdown(text) + '<span class="blinking-cursor"></span>';
    scrollToBottom();
}

window.copyCodeSnippet = function(btn) {
    const pre = btn.closest('.code-block-wrapper').querySelector('pre');
    const codeText = pre.textContent;
    navigator.clipboard.writeText(codeText).then(() => {
        btn.textContent = 'COPIED!';
        setTimeout(() => { btn.textContent = 'COPY'; }, 2000);
    });
};