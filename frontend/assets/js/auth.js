
const AUTH_API = 'https://hafihub-service.onrender.com/api/auth';

const registerForm = document.getElementById('registerForm');
const loginForm = document.getElementById('loginForm');

// ======================================
// REGISTER: BUSINESS NAME FIELD
// ======================================

const roleSelect = document.getElementById('role');
const businessNameGroup = document.getElementById('businessNameGroup');
const businessNameInput = document.getElementById('business_name');

function updateBusinessNameField() {
    if (!roleSelect || !businessNameInput) return;

    const isProvider = roleSelect.value === 'provider';

    if (businessNameGroup) {
        businessNameGroup.style.display = isProvider ? 'block' : 'none';
    }

    businessNameInput.required = isProvider;

    if (!isProvider) {
        businessNameInput.value = '';
    }
}

if (roleSelect) {
    roleSelect.addEventListener('change', updateBusinessNameField);
    updateBusinessNameField();
}

// ======================================
// REGISTER
// ======================================

if (registerForm) {
    registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const message = document.getElementById('registerMessage');

        if (!message) {
            console.error('registerMessage element is missing.');
            return;
        }

        const fullName = document.getElementById('full_name');
        const email = document.getElementById('email');
        const phone = document.getElementById('phone');
        const password = document.getElementById('password');
        const role = document.getElementById('role');
        const businessName = document.getElementById('business_name');

        if (!fullName || !email || !phone || !password || !role) {
            message.textContent = 'Registration form is missing required fields.';
            message.style.color = 'red';
            return;
        }

        const userData = {
            full_name: fullName.value.trim(),
            email: email.value.trim(),
            phone: phone.value.trim() || null,
            password: password.value,
            role: role.value,
            business_name: businessName
                ? businessName.value.trim()
                : ''
        };

        // REQUIRED FIELDS
        if (!userData.full_name || !userData.email || !userData.password) {
            message.textContent = 'Please fill in all required fields.';
            message.style.color = 'red';
            return;
        }

        // PASSWORD VALIDATION
        if (userData.password.length < 8) {
            message.textContent = 'Password must have at least 8 characters.';
            message.style.color = 'red';
            return;
        }

        // PROVIDER BUSINESS NAME VALIDATION
        if (
            userData.role === 'provider' &&
            !userData.business_name
        ) {
            message.textContent = 'Please enter your business name.';
            message.style.color = 'red';

            if (businessName) {
                businessName.focus();
            }

            return;
        }

        message.textContent = 'Creating account...';
        message.style.color = 'blue';

        // DEBUG: CHECK DATA BEFORE SENDING
        console.log('Registration data:', {
            ...userData,
            password: '[HIDDEN]'
        });

        try {
            const response = await fetch(`${AUTH_API}/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(userData)
            });

            const data = await response.json();

            console.log('Registration response:', data);

            if (!response.ok || !data.success) {
                let errorMessage = data.message || 'Registration failed.';

                if (data.errors && data.errors.length > 0) {
                    errorMessage = data.errors
                        .map(error => error.msg)
                        .join(' ');
                }

                throw new Error(errorMessage);
            }

            message.textContent =
                'Account created successfully! Please login.';

            message.style.color = 'green';

            registerForm.reset();
            updateBusinessNameField();

            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1500);

        } catch (error) {
            console.error('REGISTRATION ERROR:', error);

            message.textContent =
                error.message || 'Unable to create account.';

            message.style.color = 'red';
        }
    });
}

// ======================================
// LOGIN
// ======================================

if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const message = document.getElementById('loginMessage');

        const loginEmail = document.getElementById('loginEmail');
        const loginPassword = document.getElementById('loginPassword');

        if (!message || !loginEmail || !loginPassword) {
            console.error('Login form fields are missing.');
            return;
        }

        const credentials = {
            email: loginEmail.value.trim(),
            password: loginPassword.value
        };

        if (!credentials.email || !credentials.password) {
            message.textContent = 'Email and password are required.';
            message.style.color = 'red';
            return;
        }

        message.textContent = 'Logging in...';
        message.style.color = 'blue';

        try {
            const response = await fetch(`${AUTH_API}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(credentials)
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Login failed.');
            }

            if (!data.token) {
                throw new Error('Login response did not include a token.');
            }

            sessionStorage.setItem('hafihub_token', data.token);

            sessionStorage.setItem(
                'hafihub_user',
                JSON.stringify(data.user)
            );

            message.textContent = 'Login successful!';
            message.style.color = 'green';

            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);

        } catch (error) {
            console.error('LOGIN ERROR:', error);

            message.textContent =
                error.message || 'Unable to login.';

            message.style.color = 'red';
        }
    });
}
