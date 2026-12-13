// Deep link straight to the roster without changing the normal title flow.
export const livePortraitPreview = new URLSearchParams(window.location.search).get('portrait') === 'live';
