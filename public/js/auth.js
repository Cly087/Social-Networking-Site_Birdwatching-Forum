class AuthManager {
    constructor() {
        this.loginForm = document.getElementById('login-form');
        this.registerForm = document.getElementById('register-form');

        this.register();
        this.login();
    }

    register() {
        this.registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const status = document.getElementById('register-status');

            const formData = new FormData(e.target);
            const data = Object.fromEntries(formData.entries());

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
        this.loginForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const formData = new FormData(e.target);
            const data = Object.fromEntries(formData.entries());

            console.log(data);
        });
    }
}

const authManager = new AuthManager();