// SVG Icons
const ICON_SPARKLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5.5 2C5.77614 2 6 2.22386 6 2.5V5.5H9C9.27614 5.5 9.5 5.72386 9.5 6C9.5 6.27614 9.27614 6.5 9 6.5H6V9.5C6 9.77614 5.77614 10 5.5 10C5.22386 10 5 9.77614 5 9.5V6.5H2C1.72386 6.5 1.5 6.27614 1.5 6C1.5 5.72386 1.72386 5.5 2 5.5H5V2.5C5 2.22386 5.22386 2 5.5 2ZM19.5 7C19.7761 7 20 7.22386 20 7.5V10.5H23C23.2761 10.5 23.5 10.7239 23.5 11C23.5 11.2761 23.2761 11.5 23 11.5H20V14.5C20 14.7761 19.7761 15 19.5 15C19.2239 15 19 14.7761 19 14.5V11.5H16C15.7239 11.5 15.5 11.2761 15.5 11C15.5 10.7239 15.7239 10.5 16 10.5H19V7.5C19 7.22386 19.2239 7 19.5 7ZM13 11C13.2761 11 13.5 11.2239 13.5 11.5V15.5H17.5C17.7761 15.5 18 15.7239 18 16C18 16.2761 17.7761 16.5 17.5 16.5H13.5V20.5C13.5 20.7761 13.2761 21 13 21C12.7239 21 12.5 20.7761 12.5 20.5V16.5H8.5C8.22386 16.5 8 16.2761 8 16C8 15.7239 8.22386 15.5 8.5 15.5H12.5V11.5C12.5 11.2239 12.7239 11 13 11Z"/></svg>`;
const ICON_COPY = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;

let activeModal = null;
let currentInputTarget = null;

// --- Helper Functions ---
function getOffsetRoot(element) {
  let parent = element.parentElement;
  while (parent) {
    const style = getComputedStyle(parent);
    if (style.position !== 'static' || style.transform !== 'none') {
      return parent;
    }
    parent = parent.parentElement;
  }
  return document.body;
}

function setInputText(elem, text) {
  elem.focus();
  if (elem.tagName === 'TEXTAREA' || elem.tagName === 'INPUT') {
    const nativeTextAreaValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
    if (nativeTextAreaValueSetter) {
        nativeTextAreaValueSetter.call(elem, text);
    } else {
        elem.value = text;
    }
    elem.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    document.execCommand('selectAll', false, null);
    document.execCommand('insertText', false, text);
  }
}

function getInputText(elem) {
  if (elem.tagName === 'TEXTAREA' || elem.tagName === 'INPUT') {
    return elem.value;
  }
  return elem.innerText;
}

// --- Modal Logic ---

function closeModal() {
  if (activeModal) {
    activeModal.remove();
    activeModal = null;
    currentInputTarget = null;
  }
}

function createModal(originalText, onInsert) {
  closeModal(); // Ensure only one exists

  const backdrop = document.createElement('div');
  backdrop.className = 'gemini-modal-backdrop';
  
  // Close on click outside
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  const card = document.createElement('div');
  card.className = 'gemini-modal-card';
  backdrop.appendChild(card);

  // --- Header ---
  const header = document.createElement('div');
  header.className = 'gemini-modal-header';
  header.innerHTML = `
    <div class="gemini-header-left">
      <div class="gemini-brand-pill">
        ${ICON_SPARKLE} PromptGo
      </div>
      <div class="gemini-tabs">
        <button class="gemini-tab active" data-tab="improved">✨ Improved</button>
        <button class="gemini-tab" data-tab="original">Original</button>
      </div>
    </div>
    <button class="gemini-btn-secondary" id="gm-close-btn">✕</button>
  `;
  card.appendChild(header);

  // --- Body ---
  const body = document.createElement('div');
  body.className = 'gemini-modal-body';
  card.appendChild(body);

  // Loading State
  body.innerHTML = `
    <div class="gemini-loading-container">
      <div class="gemini-loader"></div>
      <span>Enhancing your prompt with AI...</span>
    </div>
  `;

  // --- Footer ---
  const footer = document.createElement('div');
  footer.className = 'gemini-modal-footer';
  footer.style.display = 'none'; // Hide until loaded
  footer.innerHTML = `
    <button class="gemini-btn-secondary" id="gm-copy-btn">
      ${ICON_COPY} Copy
    </button>
    <button class="gemini-btn-primary" id="gm-insert-btn">
      Insert to Chat
    </button>
  `;
  card.appendChild(footer);

  document.body.appendChild(backdrop);
  activeModal = backdrop;

  // Event Listeners for Static Elements
  header.querySelector('#gm-close-btn').addEventListener('click', closeModal);

  // --- Logic to Fetch and Update ---
  
  (async () => {
    try {
        const response = await chrome.runtime.sendMessage({
            action: 'REWRITE_PROMPT',
            text: originalText
        });

        if (response && response.success) {
            const improvedText = response.data;
            
            // Update Body with Content
            renderContent(body, improvedText, originalText);
            footer.style.display = 'flex';

            // Tab Switching Logic
            const tabs = header.querySelectorAll('.gemini-tab');
            tabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    tabs.forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    const mode = tab.dataset.tab;
                    renderContent(body, improvedText, originalText, mode);
                });
            });

            // Footer Actions
            const insertBtn = footer.querySelector('#gm-insert-btn');
            insertBtn.addEventListener('click', () => {
                onInsert(improvedText);
                closeModal();
            });

            const copyBtn = footer.querySelector('#gm-copy-btn');
            copyBtn.addEventListener('click', () => {
                navigator.clipboard.writeText(improvedText);
                copyBtn.innerHTML = 'COPIED!';
                setTimeout(() => copyBtn.innerHTML = `${ICON_COPY} Copy`, 1500);
            });

        } else {
            body.innerHTML = `<div style="color:red; text-align:center; padding:20px;">Error: ${response.error}</div>`;
        }

    } catch (err) {
        body.innerHTML = `<div style="color:red; text-align:center; padding:20px;">Extension Error: ${err.message}</div>`;
    }
  })();
}

function renderContent(container, improved, original, mode = 'improved') {
    const textToShow = mode === 'improved' ? improved : original;
    const isImproved = mode === 'improved';
    
    container.innerHTML = `
        <div class="gemini-prompt-box ${isImproved ? 'improved' : ''}">
           ${isImproved ? `<div class="gemini-tag">GPT-4 EXPERT</div>` : ''} 
           ${textToShow}
        </div>
    `;
}


// --- Injection Logic ---

function injectButton(input) {
  if (input.dataset.geminiPromptInjected === 'true') return;
  
  const btn = document.createElement('button');
  btn.className = 'gemini-prompt-btn';
  btn.innerHTML = ICON_SPARKLE;
  btn.title = 'Enhance Prompt';
  
  const parent = input.parentElement;
  if (!parent) return;
  
  const parentStyle = window.getComputedStyle(parent);
  if (parentStyle.position === 'static') {
    parent.style.position = 'relative';
  }

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const currentText = getInputText(input);
    if (!currentText || currentText.trim().length === 0) {
      alert('Please type a prompt first!');
      return;
    }

    currentInputTarget = input;
    createModal(currentText, (newText) => {
        setInputText(input, newText);
    });
  });

  parent.appendChild(btn);
  input.dataset.geminiPromptInjected = 'true';
}

function scanForInputs() {
  const inputs = document.querySelectorAll('textarea, [contenteditable="true"], [role="textbox"]');
  inputs.forEach(input => {
    if (input.dataset.geminiPromptInjected === 'true') return;
    if (input.offsetWidth > 0 && input.offsetHeight > 20) {
        injectButton(input);
    }
  });
}

const observer = new MutationObserver(() => scanForInputs());
observer.observe(document.body, { childList: true, subtree: true });

setInterval(scanForInputs, 2000);
setTimeout(scanForInputs, 1000);
