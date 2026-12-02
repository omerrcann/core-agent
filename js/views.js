import { STATE, saveDataToStorage } from './state.js';
import { createNewChat, renderChatMessages } from './chat.js';
import { checkOllamaConnection } from './ollama.js';
import { escapeHtml } from './render.js';

export function switchView(viewName) {
    const panels = document.querySelectorAll('.view-panel');
    panels.forEach(panel => panel.classList.remove('active'));

    const targetPanel = document.getElementById(`view-${viewName}`);
    if (targetPanel) {
        targetPanel.classList.add('active');
        if (viewName === 'history') loadHistoryView();
        else if (viewName === 'memory') loadMemoryView();
        else if (viewName === 'files') loadFilesView();
    }
}

export function loadHistoryView() {
    const container = document.getElementById('history-content-container');
    let html = `<div class="history-date-group">TODAY</div>`;

    const sessionIds = Object.keys(STATE.sessions);
    if (sessionIds.length === 0) {
        html += `<div style="color: var(--text-secondary); font-size: 12px; padding: 10px 0;">No history logs recorded yet.</div>`;
    }

    sessionIds.slice().reverse().forEach(id => {
        const session = STATE.sessions[id];
        html += `
            <div class="history-item-wrapper" style="display: flex; gap: 8px; align-items: center; margin-bottom: 8px;">
                <div class="history-item" onclick="switchSession('${id}')" style="flex-grow: 1; cursor: pointer;">
                    <span class="history-item-title">${escapeHtml(session.title || id)}</span>
                    <span class="history-item-time">${id}</span>
                </div>
                <button class="action-icon-btn delete" onclick="deleteSession('${id}')" style="height: 42px; padding: 0 12px;">DELETE</button>
            </div>
        `;
    });

    container.innerHTML = html;
}

window.switchSession = function(sessionId) {
    STATE.currentSessionId = sessionId;
    switchView('chat');
    renderChatMessages();
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-view') === 'chat') item.classList.add('active');
    });
};

window.deleteSession = function(sessionId) {
    if (confirm(`Are you sure you want to delete session ${sessionId}?`)) {
        delete STATE.sessions[sessionId];
        const remainingSessions = Object.keys(STATE.sessions);
        if (remainingSessions.length > 0) {
            STATE.currentSessionId = remainingSessions[remainingSessions.length - 1];
        } else {
            createNewChat();
        }
        saveDataToStorage();
        loadHistoryView();
        renderChatMessages();
    }
};

export function loadMemoryView() {
    const container = document.getElementById('memory-list');
    let html = '';

    STATE.memory.forEach(mem => {
        html += `
            <div class="memory-card" id="mem-${mem.id}">
                <div class="memory-card-content">
                    <span class="memory-card-category">${escapeHtml(mem.category)}</span>
                    <span class="memory-card-text">${escapeHtml(mem.text)}</span>
                </div>
                <div class="memory-card-actions">
                    <button class="action-icon-btn" onclick="editMemory(${mem.id})">EDIT</button>
                    <button class="action-icon-btn delete" onclick="deleteMemory(${mem.id})">DELETE</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

export function addNewMemoryItem() {
    const text = prompt('Enter new memory detail (e.g. Preferred Framework: FastAPI):');
    if (!text) return;
    const category = prompt('Enter category (e.g. USER PREFERENCES / INTERESTS):', 'USER PREFERENCES');

    const newMem = {
        id: Date.now(),
        category: (category || 'USER PREFERENCES').toUpperCase(),
        text: text
    };

    STATE.memory.push(newMem);
    loadMemoryView();
    saveDataToStorage();
}

window.editMemory = function(id) {
    const mem = STATE.memory.find(m => m.id === id);
    if (!mem) return;

    const newText = prompt('Edit memory content:', mem.text);
    if (newText !== null) {
        mem.text = newText;
        loadMemoryView();
        saveDataToStorage();
    }
};

window.deleteMemory = function(id) {
    if (confirm('Delete this memory record?')) {
        STATE.memory = STATE.memory.filter(m => m.id !== id);
        loadMemoryView();
        saveDataToStorage();
    }
};

export function loadFilesView() {
    const container = document.getElementById('files-list');
    let html = '';

    STATE.files.forEach(file => {
        html += `
            <div class="file-card">
                <div class="file-card-info">
                    <span class="file-icon">[${escapeHtml(file.type)}]</span>
                    <div>
                        <div class="file-name">${escapeHtml(file.name)}</div>
                        <div class="file-meta">${file.size} • Added ${file.date}</div>
                    </div>
                </div>
                <button class="action-icon-btn delete" onclick="deleteFile(${file.id})">REMOVE</button>
            </div>
        `;
    });

    container.innerHTML = html;
}

export function handleFileUpload(e) {
    const uploadedFiles = e.target.files;
    for (let i = 0; i < uploadedFiles.length; i++) {
        const file = uploadedFiles[i];
        const ext = file.name.split('.').pop().toUpperCase();
        const newFile = {
            id: Date.now() + i,
            name: file.name,
            type: ['PDF', 'TXT', 'DOCX', 'CSV', 'JSON', 'MD'].includes(ext) ? ext : 'FILE',
            size: `${(file.size / (1024*1024)).toFixed(1)} MB`,
            date: new Date().toISOString().split('T')[0]
        };
        STATE.files.push(newFile);
    }
    loadFilesView();
    saveDataToStorage();
}

window.deleteFile = function(id) {
    STATE.files = STATE.files.filter(f => f.id !== id);
    loadFilesView();
    saveDataToStorage();
};

export function applySettingsToDOM() {
    document.documentElement.style.setProperty('--accent', STATE.accentColor);
    document.body.style.fontSize = `${STATE.fontSize}px`;
    document.getElementById('setting-ollama-url').value = STATE.ollamaUrl;
    document.getElementById('setting-temperature').value = STATE.temperature;
    document.getElementById('temp-val').textContent = STATE.temperature;
    document.getElementById('setting-context-length').value = STATE.contextLength;
    document.getElementById('setting-font-size').value = STATE.fontSize;
    document.getElementById('setting-animations').value = STATE.animations;
    document.getElementById('setting-accent-color').value = STATE.accentColor;
}

export function saveSettingsFromDOM() {
    STATE.ollamaUrl = document.getElementById('setting-ollama-url').value;
    STATE.selectedModel = document.getElementById('setting-default-model').value;
    STATE.temperature = parseFloat(document.getElementById('setting-temperature').value);
    STATE.contextLength = parseInt(document.getElementById('setting-context-length').value);
    STATE.fontSize = parseInt(document.getElementById('setting-font-size').value);
    STATE.animations = document.getElementById('setting-animations').value;
    STATE.accentColor = document.getElementById('setting-accent-color').value;

    applySettingsToDOM();
    saveDataToStorage();
    checkOllamaConnection();

    const feedback = document.getElementById('settings-save-feedback');
    feedback.classList.remove('hidden');
    setTimeout(() => { feedback.classList.add('hidden'); }, 3000);
}