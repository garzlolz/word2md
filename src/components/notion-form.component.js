/**
 * notion-form.component.js - Notion 網址輸入表單
 */
export class NotionFormComponent {
  constructor({ onSubmit }) {
    const form = document.getElementById('notion-form');
    const urlInput = document.getElementById('notion-url');
    const tokenInput = document.getElementById('notion-token');
    const submitButton = document.getElementById('btn-notion-convert');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      submitButton.disabled = true;
      try {
        await onSubmit(urlInput.value.trim(), tokenInput.value.trim());
      } finally {
        submitButton.disabled = false;
      }
    });
  }
}
