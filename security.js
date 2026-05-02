/**
 * DISC/Nowack Test Security Layer - Iframe Protected
 */

(function () {
    const SESSION_KEY = 'stress_auth_active';

    document.addEventListener('DOMContentLoaded', () => {
        const appContainer = document.getElementById('app');

        // Check if authorized
        if (sessionStorage.getItem(SESSION_KEY) !== 'true') {
            if (window.self !== window.top) {
                document.body.innerHTML = '<div style="color:white; text-align:center; padding:50px; background:#0F172A; height:100vh;">Acceso no autorizado.</div>';
            } else {
                window.location.href = 'index.html';
            }
            return;
        }

        // Authorized! 
        if (appContainer) appContainer.style.visibility = 'visible';
        
        enableProtection();

        function enableProtection() {
            document.addEventListener('contextmenu', e => e.preventDefault());
            document.addEventListener('keydown', e => {
                if ((e.ctrlKey && (e.key === 'c' || e.key === 'u' || e.key === 's')) || e.key === 'F12') e.preventDefault();
            });
            document.addEventListener('dragstart', e => e.preventDefault());
        }
    });
})();
