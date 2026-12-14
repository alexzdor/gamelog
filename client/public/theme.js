// Применяет сохранённую тему до отрисовки страницы (без «мигания»)
try { document.documentElement.dataset.theme = localStorage.getItem('theme') || 'dark'; } catch (e) {}
