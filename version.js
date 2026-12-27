// The one place the version lives. The start screen shows it: <span data-version></span>
window.VERSION = 'RC 1.0';
document.querySelectorAll('[data-version]').forEach((el) => { el.textContent = window.VERSION; });
