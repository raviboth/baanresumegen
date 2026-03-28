/**
 * Client-side form validation helpers.
 *
 * Each validator returns `undefined` if valid, or an error message string if invalid.
 */

type ValidationResult = string | undefined;
type Validator = (value: string) => ValidationResult;

/**
 * Returns an error if the value is empty or whitespace-only.
 */
export function required(value: string): ValidationResult {
  if (!value || value.trim().length === 0) {
    return "This field is required.";
  }
  return undefined;
}

/**
 * Returns a validator that checks minimum length.
 */
export function minLength(n: number): Validator {
  return (value: string): ValidationResult => {
    if (value.length < n) {
      return `Must be at least ${n} characters.`;
    }
    return undefined;
  };
}

/**
 * Returns a validator that checks maximum length.
 */
export function maxLength(n: number): Validator {
  return (value: string): ValidationResult => {
    if (value.length > n) {
      return `Must be no more than ${n} characters.`;
    }
    return undefined;
  };
}

/**
 * Composes multiple validators into one. Returns the first error found.
 */
export function compose(...validators: Validator[]): Validator {
  return (value: string): ValidationResult => {
    for (const validate of validators) {
      const error = validate(value);
      if (error) return error;
    }
    return undefined;
  };
}

/**
 * Validates a complete form object. Returns a map of field names to error messages.
 * Fields without errors are omitted from the result.
 */
export function validateForm<T extends Record<string, string>>(
  values: T,
  rules: Partial<Record<keyof T, Validator>>,
): Partial<Record<keyof T, string>> {
  const errors: Partial<Record<keyof T, string>> = {};

  for (const key in rules) {
    const validator = rules[key];
    if (validator) {
      const error = validator(values[key] ?? "");
      if (error) {
        errors[key] = error;
      }
    }
  }

  return errors;
}
