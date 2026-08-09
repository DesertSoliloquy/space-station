// Math.random-based UUID v4. Entity ids don't need cryptographic strength,
// and this avoids depending on a `crypto` global that isn't guaranteed to
// exist in the Hermes RN runtime without an extra polyfill.
export function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
