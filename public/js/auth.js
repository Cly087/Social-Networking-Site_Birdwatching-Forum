class AuthManager {
    constructor() {
        this.loginForm = document.getElementById('login-form');
        this.registerForm = document.getElementById('register-form');
        this.logoutBtn = document.getElementById('logout-btn');
        this.userNav = document.getElementById('user-view');
        this.guestNav = document.getElementById('guest-view');

        this.register();
        this.login();
        this.logout();
    }

    register() {
        this.registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const status = document.getElementById('register-status');
            const data = Object.fromEntries(new FormData(e.target).entries());

            // Clear previous messages
            status.textContent = '';
            status.className = 'form-status';

            try {
                const response = await fetch('/M01088472/users', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });

                const result = await response.json();

                if (!response.ok || result.error) {
                    status.textContent = result.message || 'Registration failed.';
                    status.classList.add('error');
                    return;
                }

                // Registration successful
                status.textContent = 'Registration successful! Redirecting to login...';
                status.classList.add('success');

                // Wait 2 seconds before navigating
                setTimeout(() => {
                    location.hash = "login";
                }, 1500);
            } catch (error) {
                console.error('Registration error:', error);
                status.textContent = 'Something went wrong. Please try again.';
                status.classList.add('error');
            }
        });
    }

    login() {
        if (!this.loginForm) return;

        this.loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const status = document.getElementById('login-status');
            const data = Object.fromEntries(new FormData(e.target).entries());

            status.textContent = '';
            status.className = 'form-status';

            try {
                const response = await fetch('/M01088472/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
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

                setTimeout(() => {
                    this.guestNav.classList.add('hidden');
                    this.userNav.classList.remove('hidden');
                    location.hash = "browse";
                }, 1500);
            } catch (error) {
                console.error('Login error:', error);
                status.textContent = 'Something went wrong. Please try again.';
                status.classList.add('error');
            }
        });
    }

    logout() {
        this.logoutBtn.addEventListener('click', async () => {
            try {
                const response = await fetch('/M01088472/login', { method: 'DELETE' });

                if (!response.ok) {
                    console.error('Logout failed:', response.status);
                    return;
                }

                this.userNav.classList.add('hidden');
                this.guestNav.classList.remove('hidden');
                // window.navigateToRoute('login');
            } catch (error) {
                console.error('Logout error:', error);
            }
        });
    }
}

const authManager = new AuthManager();