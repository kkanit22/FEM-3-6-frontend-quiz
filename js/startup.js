
const isDarkOS = window.matchMedia('(prefers-color-scheme: dark)').matches;

document.documentElement.dataset.theme = isDarkOS ? 'dark' : 'light';
