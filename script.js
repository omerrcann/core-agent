import { STATE, loadDataFromStorage, loadSettingsFromStorage, saveDataToStorage } from './js/state.js';
import { checkOllamaConnection, changeModel } from './js/ollama.js';
import { createNewChat, handleSendMessage } from './js/chat.js';
import { switchView, addNewMemoryItem, handleFileUpload, applySettingsToDOM, saveSettingsFromDOM } from './js/views.js';

document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    loadSettingsFromStorage();
    loadDataFromStorage();
    setupEventListeners();
    applySettingsToDOM();
    checkOllamaConnection();
}

function setupEventListeners() {
    const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
    navItems.forEach((item, index) => {
        item.addEventListener('click', () => {
            if (index === 0) {
                createNewChat();
                switchView('chat');
                navItems.forEach(nav => nav.classList.remove('active'));
                navItems[1].classList.add('active');
            } else {
                const viewName = item.getAttribute('data-view');
                if (viewName) {
                    switchView(viewName);
                    navItems.forEach(nav => nav.classList.remove('active'));
                    item.classList.add('active');
                }
            }
            document.getElementById('sidebar').classList.remove('mobile-open');
        });
    });

    document.getElementById('mobile-menu-btn').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('mobile-open');
    });

    const chatInput = document.getElementById('chat-input');
    chatInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
    });

    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            createNewChat();
        }
    });

    document.getElementById('send-btn').addEventListener('click', handleSendMessage);

    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('prompt-card')) {
            const promptText = e.target.getAttribute('data-prompt');
            chatInput.value = promptText;
            chatInput.focus();
        }
    });

    document.getElementById('sidebar-model-select').addEventListener('change', (e) => {
        changeModel(e.target.value);
        saveDataToStorage();
    });

    document.getElementById('retry-connection-btn').addEventListener('click', checkOllamaConnection);
    document.getElementById('save-settings-btn').addEventListener('click', saveSettingsFromDOM);

    document.getElementById('setting-temperature').addEventListener('input', (e) => {
        document.getElementById('temp-val').textContent = e.target.value;
    });

    document.getElementById('add-memory-btn').addEventListener('click', addNewMemoryItem);

    document.getElementById('add-file-btn').addEventListener('click', () => {
        document.getElementById('hidden-file-input').click();
    });

    document.getElementById('hidden-file-input').addEventListener('change', handleFileUpload);
}