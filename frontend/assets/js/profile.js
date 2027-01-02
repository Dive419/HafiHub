const API_URL = 'https://hafihub-service.onrender.com/api';

const token = sessionStorage.getItem('hafihub_token');

let user = JSON.parse(
    sessionStorage.getItem('hafihub_user') || 'null'
);

if (!token || !user) {
    window.location.href = 'login.html';
}

const profileForm = document.getElementById('profileForm');
const fullName = document.getElementById('fullName');
const email = document.getElementById('email');
const phone = document.getElementById('phone');
const businessName = document.getElementById('businessName');
const businessField = document.getElementById('businessField');
const profileMessage = document.getElementById('profileMessage');
// LOAD LATEST PROFILE FROM DATABASE
async function loadProfile() {
    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Unable to load profile.');
        }

        user = data.user;

        sessionStorage.setItem(
            'hafihub_user',
            JSON.stringify(user)
        );

        fullName.value = user.full_name || '';
        email.value = user.email || '';
        phone.value = user.phone || '';

        if (user.role === 'provider') {
            businessField.hidden = false;
            businessName.required = true;
            businessName.value = user.business_name || '';
        }

    } catch (error) {
        profileMessage.textContent = error.message;
    }
}

loadProfile();
// DISPLAY CURRENT USER
fullName.value = user.full_name || '';
email.value = user.email || '';
phone.value = user.phone || '';

if (user.role === 'provider') {
    businessField.hidden = false;
    businessName.required = true;
    businessName.value = user.business_name || '';
}

// UPDATE PROFILE
profileForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const updatedData = {
        full_name: fullName.value.trim(),
        phone: phone.value.trim()
    };

    if (user.role === 'provider') {
        updatedData.business_name = businessName.value.trim();
    }

    try {
        profileMessage.textContent = 'Saving changes...';

        const response = await fetch(`${API_URL}/auth/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(updatedData)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Profile update failed.');
        }

        user = {
            ...user,
            ...data.user
        };

        sessionStorage.setItem(
            'hafihub_user',
            JSON.stringify(user)
        );

        profileMessage.textContent = 'Profile updated successfully!';

    } catch (error) {
        profileMessage.textContent = error.message;
    }
});

// LOGOUT
const logoutBtn = document.getElementById('logoutBtn');

if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('hafihub_token');
        sessionStorage.removeItem('hafihub_user');

        window.location.href = 'login.html';
    });
}
// CHANGE PASSWORD
const passwordForm = document.getElementById('passwordForm');

if (passwordForm) {
    passwordForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const currentPassword =
            document.getElementById('currentPassword').value;

        const newPassword =
            document.getElementById('newPassword').value;

        const confirmPassword =
            document.getElementById('confirmPassword').value;

        const passwordMessage =
            document.getElementById('passwordMessage');

        if (newPassword !== confirmPassword) {
            passwordMessage.textContent =
                'New passwords do not match.';
            return;
        }

        try {
            passwordMessage.textContent = 'Updating password...';

            const response = await fetch(
                `${API_URL}/auth/change-password`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        current_password: currentPassword,
                        new_password: newPassword
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || 'Unable to change password.'
                );
            }

            passwordMessage.textContent =
                'Password changed successfully!';

            passwordForm.reset();

        } catch (error) {
            passwordMessage.textContent = error.message;
        }
    });
}
// PROVIDER BUSINESS PROFILE
const businessProfileSection =
    document.getElementById('businessProfileSection');

const businessProfileForm =
    document.getElementById('businessProfileForm');

const businessMessage =
    document.getElementById('businessMessage');

async function loadBusinessProfile() {
    if (!businessProfileSection || user.role !== 'provider') {
        return;
    }

    businessProfileSection.hidden = false;

    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Unable to load profile.');
        }

        const business = data.user;

        document.getElementById('businessName').value =
            business.business_name || '';

        document.getElementById('businessDescription').value =
            business.description || '';

        document.getElementById('province').value =
            business.province || '';

        document.getElementById('district').value =
            business.district || '';

        document.getElementById('sector').value =
            business.sector || '';

        document.getElementById('businessAddress').value =
            business.address || '';

    } catch (error) {
        businessMessage.textContent = error.message;
    }
}

if (businessProfileForm) {
    businessProfileForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const businessData = {
            business_name:
                document.getElementById('businessName').value.trim(),

            description:
                document.getElementById('businessDescription').value.trim(),

            province:
                document.getElementById('province').value.trim(),

            district:
                document.getElementById('district').value.trim(),

            sector:
                document.getElementById('sector').value.trim(),

            address:
                document.getElementById('businessAddress').value.trim()
        };

        try {
            businessMessage.textContent = 'Saving business profile...';

            const response = await fetch(
                `${API_URL}/auth/business-profile`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(businessData)
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || 'Unable to save business profile.'
                );
            }

            businessMessage.textContent =
                'Business profile updated successfully!';

        } catch (error) {
            businessMessage.textContent = error.message;
        }
    });
}

loadBusinessProfile();