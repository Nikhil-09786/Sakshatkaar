// Outline icons drawn on a 24 x 24 grid.
const PATHS = {
    back: 'M10 19l-7-7m0 0l7-7m-7 7h18',
    chat: 'M8 10v2m4-4v6m4-4v2M5 4h14a2 2 0 012 2v9a2 2 0 01-2 2h-7l-5 4v-4H5a2 2 0 01-2-2V6a2 2 0 012-2z',
    clock: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
    mic: 'M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z',
    plus: 'M12 4v16m8-8H4',
    soundOn: 'M11 5L6 9H3v6h3l5 4V5zm4.5 3.5a5 5 0 010 7m2.8-9.8a9 9 0 010 12.6',
    soundOff: 'M11 5L6 9H3v6h3l5 4V5zm5 4.5l5 5m0-5l-5 5',
    warning: 'M12 9v3.5m0 3.5h.01M10.3 4.3L2.6 17.5A2 2 0 004.3 20.5h15.4a2 2 0 001.7-3L13.7 4.3a2 2 0 00-3.4 0z',
    chevron: 'M9 5l7 7-7 7',
};

export default function Icon({ name, className = 'w-5 h-5' }) {
    return (
        <svg className={`${className} shrink-0`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={PATHS[name]} />
        </svg>
    );
}
