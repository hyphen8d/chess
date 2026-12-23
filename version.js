// The one place the version lives. The start card shows it: <span data-version></span>
window.VERSION = 'Beta 3';
document.querySelectorAll('[data-version]').forEach((el) => { el.textContent = window.VERSION; });
