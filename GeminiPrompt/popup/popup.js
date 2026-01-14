document.addEventListener('DOMContentLoaded', () => {
    const apiKeyInput = document.getElementById('apiKey');
    const modelNameInput = document.getElementById('modelName');
    const systemPromptInput = document.getElementById('systemPrompt');
    const saveBtn = document.getElementById('saveBtn');
    const statusDiv = document.getElementById('status');

    // Load saved settings
    chrome.storage.local.get(['geminiApiKey', 'modelName', 'systemPrompt'], (result) => {
        if (result.geminiApiKey) {
            apiKeyInput.value = result.geminiApiKey;
        }
        if (result.modelName) {
            modelNameInput.value = result.modelName;
        }
        if (result.systemPrompt) {
            systemPromptInput.value = result.systemPrompt;
        }
    });

    saveBtn.addEventListener('click', () => {
        const apiKey = apiKeyInput.value.trim();
        const modelName = modelNameInput ? modelNameInput.value.trim() : 'gemini-1.5-flash';
        const systemPrompt = systemPromptInput.value.trim();

        if (!apiKey) {
            showStatus('Please enter an API Key', 'error');
            return;
        }

        chrome.storage.local.set({
            geminiApiKey: apiKey,
            modelName: modelName,
            systemPrompt: systemPrompt
        }, () => {
            showStatus('Settings saved!', 'success');
        });
    });

    function showStatus(text, type) {
        statusDiv.textContent = text;
        statusDiv.className = 'status ' + type;
        setTimeout(() => {
            statusDiv.textContent = '';
            statusDiv.className = 'status';
        }, 3000);
    }
});
