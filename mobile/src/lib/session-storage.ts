// The web build uses the browser's own localStorage.
export const sessionPersistenceAvailable = typeof globalThis.localStorage !== 'undefined';
