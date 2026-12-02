export const COLOR_MODE_KEY = 'shelflyd-color-mode';

/**
 * Runs before the page paints (inline in <head>), so a dark-mode dashboard never flashes white. Only on dashboard
 * and admin pages.
 */
export const COLOR_MODE_SCRIPT = `(function(){try{var p=location.pathname,h=location.hostname;if(!(p.indexOf('/dashboard')===0||p.indexOf('/admin')===0||h.indexOf('app.')===0||h.indexOf('admin.')===0))return;var m=localStorage.getItem('${COLOR_MODE_KEY}');if(m==='dark'||(m!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}})();`;
