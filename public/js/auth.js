import { navigateToRoute } from './navigation.js';

class AuthManager {
    constructor() {
        this.loginForm = document.getElementById('login-form');
        this.registerForm = document.getElementById('register-form');
        this.logoutBtn = document.getElementById('logout-btn');
        this.userNav = document.getElementById('user-view');
        this.guestNav = document.getElementById('guest-view');

        this.checkSession();
        this.register();
        this.login();
        this.logout();
    }

    toggleNav(isLoggedIn) {
        if (!this.userNav || !this.guestNav) return;
        this.guestNav.classList.toggle('hidden', isLoggedIn);
        this.userNav.classList.toggle('hidden', !isLoggedIn);
    }

    async checkSession() {
        try {
            const response = await fetch('/M01088472/login');
            const result = await response.json();

            const isLoggedIn = response.ok && result.login === true;

            this.toggleNav(isLoggedIn);
            window.dispatchEvent(new CustomEvent('authstatechange', {
                detail: { loggedIn: isLoggedIn }
            }));
        } catch (error) {
            console.error('Session check failed:', error);
        }
    }


    register() {
        this.registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const status = document.getElementById('register-status');
            const data = Object.fromEntries(new FormData(e.target).entries());

            status.textContent = '';
            status.className = 'form-status';

            try {
                const response = await fetch('/M01088472/users', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });

                const result = await response.json();

                if (!response.ok || result.error) {
                    status.textContent = result.message || 'Registration failed.';
                    status.classList.add('error');
                    return;
                }

                status.textContent = 'Registration successful! Redirecting to login...';
                status.classList.add('success');
                this.registerForm.reset();

                setTimeout(() => {
                    status.textContent = '';
                    navigateToRoute('login');
                }, 1500);
            } catch (error) {
                console.error('Registration error:', error);
                status.textContent = 'Something went wrong. Please try again.';
                status.classList.add('error');
            }
        });
    }

    login() {
        this.loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const status = document.getElementById('login-status');
            const data = Object.fromEntries(new FormData(e.target).entries());

            status.textContent = '';
            status.className = 'form-status';

            try {
                const response = await fetch('/M01088472/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });

                const result = await response.json();

                if (!response.ok || result.error) {
                    status.textContent = result.message || 'Login failed.';
                    status.classList.add('error');
                    return;
                }

                status.textContent = 'Login successful! Redirecting to browse...';
                status.classList.add('success');
                this.loginForm.reset();

                setTimeout(() => {
                    status.textContent = '';
                    this.toggleNav(true);
                    window.dispatchEvent(new CustomEvent('authstatechange', {
                        detail: { loggedIn: true }
                    }));
                    navigateToRoute('browse');
                }, 1500);
            } catch (error) {
                console.error('Login error:', error);
                status.textContent = 'Something went wrong. Please try again.';
                status.classList.add('error');
            }
        });
    }

    logout() {
        this.logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                const response = await fetch('/M01088472/login', { method: 'DELETE' });

                if (!response.ok) {
                    console.error('Logout failed:', response.status);
                    return;
                }

                this.toggleNav(false);
                window.dispatchEvent(new CustomEvent('authstatechange', {
                    detail: { loggedIn: false }
                }));
                navigateToRoute('login');
            } catch (error) {
                console.error('Logout error:', error);
            }
        });
    }
}

export function initialiseAuth() {
    return new AuthManager();
}