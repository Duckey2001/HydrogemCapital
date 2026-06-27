// Form Validation System with Real-time Feedback
class FormValidator {
  constructor(form, rules = {}) {
    this.form = form;
    this.rules = rules;
    this.errors = {};
    this.init();
  }

  init() {
    // Add real-time validation listeners
    Object.keys(this.rules).forEach(fieldName => {
      const field = this.form.querySelector(`[name="${fieldName}"]`);
      if (field) {
        field.addEventListener('blur', () => this.validateField(fieldName));
        field.addEventListener('input', () => {
          if (this.errors[fieldName]) {
            this.validateField(fieldName);
          }
        });
      }
    });

    // Form submit handler
    this.form.addEventListener('submit', (e) => {
      if (!this.validateForm()) {
        e.preventDefault();
        return false;
      }
    });
  }

  validateField(fieldName) {
    const field = this.form.querySelector(`[name="${fieldName}"]`);
    const rules = this.rules[fieldName];
    const value = field ? field.value.trim() : '';
    const errors = [];

    if (!rules) return true;

    // Required validation
    if (rules.required && !value) {
      errors.push('This field is required');
    }

    // Email validation
    if (rules.email && value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        errors.push('Please enter a valid email address');
      }
    }

    // Min length validation
    if (rules.minLength && value.length < rules.minLength) {
      errors.push(`Minimum ${rules.minLength} characters required`);
    }

    // Max length validation
    if (rules.maxLength && value.length > rules.maxLength) {
      errors.push(`Maximum ${rules.maxLength} characters allowed`);
    }

    // Pattern validation
    if (rules.pattern && value) {
      if (!rules.pattern.test(value)) {
        errors.push(rules.patternMessage || 'Invalid format');
      }
    }

    // Custom validation
    if (rules.custom && typeof rules.custom === 'function') {
      const customError = rules.custom(value);
      if (customError) {
        errors.push(customError);
      }
    }

    // Match field validation (for password confirmation)
    if (rules.match && value) {
      const matchField = this.form.querySelector(`[name="${rules.match}"]`);
      if (matchField && value !== matchField.value) {
        errors.push('Fields do not match');
      }
    }

    // Update errors
    if (errors.length > 0) {
      this.errors[fieldName] = errors;
      this.showError(field, errors[0]);
      return false;
    } else {
      delete this.errors[fieldName];
      this.clearError(field);
      return true;
    }
  }

  validateForm() {
    let isValid = true;
    Object.keys(this.rules).forEach(fieldName => {
      if (!this.validateField(fieldName)) {
        isValid = false;
      }
    });
    return isValid;
  }

  showError(field, message) {
    // Remove existing error
    this.clearError(field);

    // Add error class
    field.classList.add('validation-error');

    // Create error message element
    const errorEl = document.createElement('div');
    errorEl.className = 'error-message';
    errorEl.textContent = message;
    errorEl.style.cssText = `
      color: #f44336;
      font-size: 12px;
      margin-top: 5px;
      display: block;
    `;

    // Insert after field
    field.parentNode.insertBefore(errorEl, field.nextSibling);
  }

  clearError(field) {
    field.classList.remove('validation-error');
    const errorEl = field.parentNode.querySelector('.error-message');
    if (errorEl) {
      errorEl.remove();
    }
  }

  getErrors() {
    return this.errors;
  }

  isValid() {
    return Object.keys(this.errors).length === 0;
  }
}

// Add validation styles if not present
if (!document.getElementById('validation-styles')) {
  const style = document.createElement('style');
  style.id = 'validation-styles';
  style.textContent = `
    .validation-error {
      border-color: #f44336 !important;
      box-shadow: 0 0 0 2px rgba(244, 67, 54, 0.2) !important;
    }
    
    .validation-success {
      border-color: #4caf50 !important;
      box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.2) !important;
    }
    
    .error-message {
      animation: slideDown 0.3s ease-out;
    }
    
    @keyframes slideDown {
      from {
        opacity: 0;
        transform: translateY(-10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `;
  document.head.appendChild(style);
}

// Helper function to create validator
function createValidator(formSelector, rules) {
  const form = document.querySelector(formSelector);
  if (form) {
    return new FormValidator(form, rules);
  }
  return null;
}

// Common validation rules
const commonRules = {
  email: {
    required: true,
    email: true
  },
  password: {
    required: true,
    minLength: 8,
    pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
    patternMessage: 'Password must contain at least one uppercase letter, one lowercase letter, and one number'
  },
  confirmPassword: {
    required: true,
    match: 'password'
  },
  name: {
    required: true,
    minLength: 2,
    maxLength: 100
  },
  phone: {
    pattern: /^[\d\s\-\+\(\)]+$/,
    patternMessage: 'Please enter a valid phone number'
  },
  required: {
    required: true
  }
};

// Make available globally
window.FormValidator = FormValidator;
window.createValidator = createValidator;
window.commonRules = commonRules;
