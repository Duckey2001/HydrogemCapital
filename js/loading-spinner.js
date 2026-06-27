// Loading Spinner System
class LoadingSpinner {
  constructor() {
    this.spinner = null;
    this.overlay = null;
    this.init();
  }

  init() {
    // Create loading overlay if it doesn't exist
    if (!document.getElementById('loading-overlay')) {
      this.overlay = document.createElement('div');
      this.overlay.id = 'loading-overlay';
      this.overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(10, 14, 31, 0.8);
        display: none;
        justify-content: center;
        align-items: center;
        z-index: 99999;
        backdrop-filter: blur(5px);
      `;

      this.spinner = document.createElement('div');
      this.spinner.className = 'spinner';
      this.spinner.style.cssText = `
        width: 50px;
        height: 50px;
        border: 4px solid rgba(250, 206, 52, 0.3);
        border-top: 4px solid #face34;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      `;

      // Add spinner animation if not already present
      if (!document.getElementById('spinner-animations')) {
        const style = document.createElement('style');
        style.id = 'spinner-animations';
        style.textContent = `
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `;
        document.head.appendChild(style);
      }

      this.overlay.appendChild(this.spinner);
      document.body.appendChild(this.overlay);
    } else {
      this.overlay = document.getElementById('loading-overlay');
      this.spinner = this.overlay.querySelector('.spinner');
    }
  }

  show(message = 'Loading...') {
    if (!this.overlay) this.init();
    
    // Add message if provided
    if (message && !this.overlay.querySelector('.spinner-message')) {
      const messageEl = document.createElement('div');
      messageEl.className = 'spinner-message';
      messageEl.style.cssText = `
        color: #face34;
        margin-top: 20px;
        font-size: 16px;
        font-weight: 500;
      `;
      messageEl.textContent = message;
      this.overlay.appendChild(messageEl);
    }

    this.overlay.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }

  hide() {
    if (this.overlay) {
      this.overlay.style.display = 'none';
      document.body.style.overflow = '';
      
      // Remove message if exists
      const messageEl = this.overlay.querySelector('.spinner-message');
      if (messageEl) {
        messageEl.remove();
      }
    }
  }

  // Show mini spinner for buttons
  showMini(button, originalText = '') {
    button.disabled = true;
    button.dataset.originalText = originalText || button.textContent;
    button.innerHTML = `
      <span style="display: inline-block; width: 16px; height: 16px; border: 2px solid rgba(250, 206, 52, 0.3); border-top: 2px solid #face34; border-radius: 50%; animation: spin 1s linear infinite; vertical-align: middle; margin-right: 8px;"></span>
      Loading...
    `;
  }

  hideMini(button) {
    button.disabled = false;
    if (button.dataset.originalText) {
      button.textContent = button.dataset.originalText;
      delete button.dataset.originalText;
    }
  }

  // Show inline spinner for specific elements
  showInline(element, size = 'small') {
    const sizes = {
      small: '20px',
      medium: '30px',
      large: '40px'
    };

    const spinner = document.createElement('div');
    spinner.className = 'inline-spinner';
    spinner.style.cssText = `
      width: ${sizes[size]};
      height: ${sizes[size]};
      border: 3px solid rgba(250, 206, 52, 0.3);
      border-top: 3px solid #face34;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      display: inline-block;
      vertical-align: middle;
    `;

    element.appendChild(spinner);
    return spinner;
  }

  hideInline(spinner) {
    if (spinner && spinner.parentNode) {
      spinner.parentNode.removeChild(spinner);
    }
  }
}

// Create global instance
const loading = new LoadingSpinner();

// Make available globally
window.loading = loading;

// Helper function for async operations with loading
async function withLoading(promise, options = {}) {
  const { 
    message = 'Loading...', 
    showOverlay = true,
    button = null 
  } = options;

  try {
    if (showOverlay) {
      loading.show(message);
    }
    if (button) {
      loading.showMini(button);
    }

    const result = await promise;
    return result;
  } finally {
    if (showOverlay) {
      loading.hide();
    }
    if (button) {
      loading.hideMini(button);
    }
  }
}

// Make helper available globally
window.withLoading = withLoading;
