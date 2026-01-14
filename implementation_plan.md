# Implementation Plan - GeminiPrompt Premium UI

## Goal Description
Upgrade the extension from a simple "auto-replace" tool to a premium "Prompt Engineering Station". When the user clicks the Sparkle button, a beautiful modal overlay will appear, allowing them to review the improved prompt before inserting it.

## User Review Required
> [!NOTE]
> **UX Change**: This changes the workflow. 
> Old: Click -> Text changes instantly.
> New: Click -> Modal opens -> Review "Improved" version -> Click "Insert".
> This is closer to the requested "PrettyPrompt" behavior.

## Proposed Changes

### [MODIFY] [content.js](file:///C:/Users/nrkka/.gemini/antigravity/brain/ccbdaf4b-a543-44b3-a630-9581a7cb6e60/GeminiPrompt/content.js)
- **Remove**: Direct call to `setInputText` after API response.
- **Add**: `createModal()` function.
- **Logic**:
    1.  User clicks Sparkle.
    2.  Modal opens with "Loading..." state.
    3.  Background fetches improved prompt.
    4.  Modal updates with "Improved" text.
    5.  User clicks "Insert" -> modal closes, text is placed in input.

### [MODIFY] [styles.css](file:///C:/Users/nrkka/.gemini/antigravity/brain/ccbdaf4b-a543-44b3-a630-9581a7cb6e60/GeminiPrompt/styles.css)
- **Add**: Extensive styles for the Modal.
    - Backdrop blur.
    - Card container (white/dark mode aware).
    - Tabs (Original / Improved).
    - Action buttons (Copy, Insert).
    - Typography improvements (Inter/System font).

### [NO CHANGE] [background.js]
- logic remains the same (just fetching text).

## Verification Plan
1.  **Reload Extension**.
2.  **Go to ChatGPT**.
3.  **Type** "help me".
4.  **Click Sparkle**.
5.  **Verify**: beautiful modal appears.
6.  **Verify**: Text loads.
7.  **Click Insert**: Text appears in ChatGPT input.
