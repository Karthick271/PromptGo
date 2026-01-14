
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'REWRITE_PROMPT') {
        handleRewrite(request.text).then(sendResponse);
        return true; // Keep channel open for async response
    }
});

async function handleRewrite(userText) {
    try {
        const data = await chrome.storage.local.get(['geminiApiKey', 'modelName', 'systemPrompt']);
        const apiKey = data.geminiApiKey;

        // Sanitize model name: remove 'models/' prefix if user pasted it
        let model = data.modelName || 'gemini-1.5-flash';
        if (model.startsWith('models/')) {
            model = model.replace('models/', '');
        }

        let systemInstruction = data.systemPrompt;

        if (!apiKey) {
            return { success: false, error: 'No API Key found. Please set it in the extension popup.' };
        }

        if (!systemInstruction) {
            systemInstruction = 'Act as a senior prompt engineer. Rewrite the following user input into a highly effective, detailed, and structured prompt for a large language model. Keep the intent exactly the same, but improve clarity, context, and structure. Output ONLY the rewritten prompt, no explanations.';
        }

        const mkUrl = (m) => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${apiKey}`;
        const payload = {
            contents: [{
                parts: [{
                    text: `${systemInstruction}\n\nUser Input:\n${userText}`
                }]
            }]
        };

        const response = await fetch(mkUrl(model), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            // If Model Not Found (404), trigger AUTO-HEAL
            if (response.status === 404) {
                console.log('--- AUTO-HEAL: Model not found. Searching for valid fallback... ---');
                try {
                    // Fetch valid models
                    const listResp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
                    const listData = await listResp.json();

                    // Find a good fallback (prefer flash, then pro, then anything 'generateContent')
                    const validModels = listData.models?.filter(m => m.supportedGenerationMethods?.includes('generateContent')) || [];
                    // Sort to prefer flash
                    const fallback = validModels.find(m => m.name.includes('flash')) ||
                        validModels.find(m => m.name.includes('pro')) ||
                        validModels[0];

                    if (fallback) {
                        let newModel = fallback.name.replace('models/', '');
                        console.log(`--- AUTO-HEAL: Switching to ${newModel} and retrying... ---`);

                        // RETRY REQUEST
                        const retryResponse = await fetch(mkUrl(newModel), {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(payload)
                        });

                        if (retryResponse.ok) {
                            const retryResult = await retryResponse.json();
                            const retryText = retryResult.candidates?.[0]?.content?.parts?.[0]?.text;

                            // Save this working model for future use
                            chrome.storage.local.set({ modelName: newModel });

                            return { success: true, data: retryText.trim() };
                        }
                    }
                } catch (e) {
                    console.error('Auto-heal failed:', e);
                }
            }

            const errorData = await response.json();
            console.error('Gemini API Error:', errorData);
            const errorMessage = errorData.error?.message || errorData.error?.status || 'API Request Failed';
            return { success: false, error: `${errorMessage} (Model: ${model})` };
        }

        const result = await response.json();
        const rewrittenText = result.candidates?.[0]?.content?.parts?.[0]?.text;

        if (rewrittenText) {
            return { success: true, data: rewrittenText.trim() };
        } else {
            return { success: false, error: 'Empty response from Gemini' };
        }

    } catch (error) {
        return { success: false, error: error.message };
    }
}
