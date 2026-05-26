'use strict';

const TOKEN_KEY = 'db_token';

function getToken() { return localStorage.getItem(TOKEN_KEY); }
function setToken(t) { localStorage.setItem(TOKEN_KEY, t); }
function clearToken() { localStorage.removeItem(TOKEN_KEY); }

document.addEventListener('DOMContentLoaded', async () => {
    // Already authenticated → go straight to the board
    const token = getToken();
    const username = localStorage.getItem('db_username');
    
    if (token && username) {
        window.location.href = 'board.html';
        return;
    }
    
    // Показываем формы входа/регистрации
    const loggedOutDiv = document.getElementById('auth-logged-out');
    if (loggedOutDiv) loggedOutDiv.style.display = 'flex';
});

// Эти функции будут переопределены Firebase скриптом в index.html
window.openLoginModal = function() {
    const modal = document.getElementById('login-modal-overlay');
    if (modal) modal.classList.add('open');
    const form = document.getElementById('login-form');
    if (form) form.reset();
    const errorEl = document.getElementById('login-error');
    if (errorEl) errorEl.textContent = '';
    setTimeout(() => {
        const usernameInput = document.getElementById('login-username');
        if (usernameInput) usernameInput.focus();
    }, 50);
};

window.closeLoginModal = function() {
    const modal = document.getElementById('login-modal-overlay');
    if (modal) modal.classList.remove('open');
};

window.openRegisterModal = function() {
    const modal = document.getElementById('register-modal-overlay');
    if (modal) modal.classList.add('open');
    const form = document.getElementById('register-form');
    if (form) form.reset();
    const errorEl = document.getElementById('register-error');
    if (errorEl) errorEl.textContent = '';
    setTimeout(() => {
        const usernameInput = document.getElementById('register-username');
        if (usernameInput) usernameInput.focus();
    }, 50);
};

window.closeRegisterModal = function() {
    const modal = document.getElementById('register-modal-overlay');
    if (modal) modal.classList.remove('open');
};

// ESC closes modals
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { 
        closeLoginModal(); 
        closeRegisterModal(); 
    }
});

// Click backdrop to close
const loginModalOverlay = document.getElementById('login-modal-overlay');
if (loginModalOverlay) {
    loginModalOverlay.addEventListener('click', e => {
        if (e.target === e.currentTarget) closeLoginModal();
    });
}

const registerModalOverlay = document.getElementById('register-modal-overlay');
if (registerModalOverlay) {
    registerModalOverlay.addEventListener('click', e => {
        if (e.target === e.currentTarget) closeRegisterModal();
    });
}