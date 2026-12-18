// Basic client-side form validation helpers.
// Returns an error message string, or '' when the value is valid.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validateRequired(value, fieldName) {
  return value.trim() ? '' : `${fieldName} is required.`
}

export function validateEmail(value) {
  if (!value.trim()) return 'Email is required.'
  return EMAIL_PATTERN.test(value.trim()) ? '' : 'Enter a valid email address.'
}

export function validatePassword(value, { checkStrength = false } = {}) {
  if (!value) return 'Password is required.'
  if (!checkStrength) return ''
  if (value.length < 8) return 'Use at least 8 characters.'
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Include at least one letter and one number.'
  return ''
}

/** Runs a { field: validatorFn } map against form values. */
export function validateForm(values, rules) {
  const errors = {}
  for (const [field, rule] of Object.entries(rules)) {
    const message = rule(values[field] ?? '')
    if (message) errors[field] = message
  }
  return errors
}
