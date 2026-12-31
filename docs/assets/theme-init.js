// Runs before the page is drawn, so the saved theme is applied with no flash. Same key and attribute as the portfolio.
try { var t = localStorage.getItem('theme'); if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t); } catch (e) { /* no storage: the page follows the system setting */ }
