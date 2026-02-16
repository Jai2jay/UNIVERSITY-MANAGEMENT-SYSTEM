export const required = (value) => (value ? '' : 'This field is required');

export const email = (value) => {
  if (!value) return 'Email is required';
  return /\S+@\S+\.\S+/.test(value) ? '' : 'Enter a valid email address';
};

export const minLength = (min) => (value) => {
  if (!value) return 'This field is required';
  return value.length >= min ? '' : `Must be at least ${min} characters`;
};

export const maxLength = (max) => (value) => {
  if (!value) return '';
  return value.length <= max ? '' : `Must be at most ${max} characters`;
};

export const phone = (value) => {
  if (!value) return 'Phone number is required';
  return /^[+]?[\d\s-]{10,15}$/.test(value) ? '' : 'Enter a valid phone number';
};

export const passwordMatch = (password) => (value) =>
  value === password ? '' : 'Passwords do not match';

export const validateForm = (values, rules) => {
  const errors = {};
  Object.keys(rules).forEach((field) => {
    const fieldRules = Array.isArray(rules[field]) ? rules[field] : [rules[field]];
    for (const rule of fieldRules) {
      const error = rule(values[field]);
      if (error) {
        errors[field] = error;
        break;
      }
    }
  });
  return errors;
};
