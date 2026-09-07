export const STATE = {
    ollamaUrl: 'http://127.0.0.1:11434',
    selectedModel: 'llama3.1:latest',
    temperature: 0.7,
    contextLength: 32768,
    fontSize: 14,
    animations: 'ON',
    accentColor: '#B6FF00',
    currentSessionId: 'SESSION_001',
    sessions: {},
    memory: [
        { id: 1, category: 'USER PREFERENCES', text: 'Preferred Language: Turkish' },
        { id: 2, category: 'USER PREFERENCES', text: 'AI Response Style: Detailed & Technical' },
        { id: 3, category: 'INTERESTS', text: 'AI, Data Science, Software Development, Statistics' }
    ],
    files: [
        { id: 1, name: 'thesis_draft.pdf', type: 'PDF', size: '2.4 MB', date: '2026-06-12' },
        { id: 2, name: 'project_notes.md', type: 'MD', size: '45 KB', date: '2026-08-04' },
        { id: 3, name: 'ecommerce_dataset.csv', type: 'CSV', size: '14.8 MB', date: '2026-02-18' }
    ],
    modelsList: [],
    isOllamaConnected: false,
    tokenCount: 0,
    latency: 0
};

export function loadDataFromStorage() {
    const savedSessions = localStorage.getItem('chat_history');
    if (savedSessions) {
        STATE.sessions = JSON.parse(savedSessions);
    } else {
        STATE.sessions = {
            'SESSION_001': { title: 'Initial Session', messages: [] }
        };
    }

    const savedMemory = localStorage.getItem('memory');
    if (savedMemory) STATE.memory = JSON.parse(savedMemory);

    const savedFiles = localStorage.getItem('files');
    if (savedFiles) STATE.files = JSON.parse(savedFiles);

    const savedModel = localStorage.getItem('selected_model');
    if (savedModel) STATE.selectedModel = savedModel;
}

export function loadSettingsFromStorage() {
    const savedSettings = localStorage.getItem('settings');
    if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        STATE.ollamaUrl = parsed.ollamaUrl || STATE.ollamaUrl;
        STATE.temperature = parsed.temperature ?? STATE.temperature;
        STATE.contextLength = parsed.contextLength || STATE.contextLength;
        STATE.fontSize = parsed.fontSize || STATE.fontSize;
        STATE.animations = parsed.animations || STATE.animations;
        STATE.accentColor = parsed.accentColor || STATE.accentColor;
    }
}

export function saveDataToStorage() {
    localStorage.setItem('chat_history', JSON.stringify(STATE.sessions));
    localStorage.setItem('memory', JSON.stringify(STATE.memory));
    localStorage.setItem('files', JSON.stringify(STATE.files));
    localStorage.setItem('selected_model', STATE.selectedModel);
    localStorage.setItem('settings', JSON.stringify({
        ollamaUrl: STATE.ollamaUrl,
        temperature: STATE.temperature,
        contextLength: STATE.contextLength,
        fontSize: STATE.fontSize,
        animations: STATE.animations,
        accentColor: STATE.accentColor
    }));
}