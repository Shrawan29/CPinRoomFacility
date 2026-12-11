// A login credential is either a 6-digit PIN or a password.
// Both are stored the same way (bcrypt hash in passwordHash).
export const PIN_PATTERN = /^\d{6}$/;
export const PASSWORD_MIN_LENGTH = 8;

export const isPin = (value) => PIN_PATTERN.test(String(value ?? ""));

const isWeakPin = (pin) => {
  if (/^(\d)\1{5}$/.test(pin)) return true;

  const digits = pin.split("").map(Number);
  const steps = digits.slice(1).map((d, i) => d - digits[i]);
  return steps.every((s) => s === 1) || steps.every((s) => s === -1);
};

// Returns an error message, or "" when the value can be set as a PIN or password.
export const credentialError = (value) => {
  const credential = String(value ?? "");

  if (isPin(credential)) {
    return isWeakPin(credential)
      ? "That PIN is too easy to guess — avoid the same digit repeated or a run like 123456"
      : "";
  }

  if (credential.length < PASSWORD_MIN_LENGTH) {
    return `Use a 6-digit PIN, or a password of at least ${PASSWORD_MIN_LENGTH} characters`;
  }

  return "";
};
