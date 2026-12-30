const read = (store, key) => {
    try {
        return JSON.parse(store.getItem(key));
    } catch {
        return null;
    }
};
const write = (store, key, value) => {
    try {
        store.setItem(key, JSON.stringify(value));
    } catch {
        // Storage can be full or blocked. The app still works, it only forgets.
    }
};

// The interview in progress, so that a page refresh does not lose it.
const DRAFT = 'interview-in-progress';
export const loadDraft = () => read(sessionStorage, DRAFT);
export const saveDraft = (interview) => write(sessionStorage, DRAFT, interview);
export const clearDraft = () => sessionStorage.removeItem(DRAFT);

// Choices to remember on this device.
const SETTINGS = 'settings';
const defaults = { accent: 'en-IN', readAloud: true };
export const loadSettings = () => ({ ...defaults, ...read(localStorage, SETTINGS) });
export const saveSettings = (changes) => write(localStorage, SETTINGS, { ...loadSettings(), ...changes });

export const loadUser = () => read(localStorage, 'user');
