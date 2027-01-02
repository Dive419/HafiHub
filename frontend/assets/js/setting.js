const API_URL = 'https://hafihub-service.onrender.com/api';
const SERVER_URL = 'https://hafihub-service.onrender.com';

const token = sessionStorage.getItem('hafihub_token');

let user = {};

try {
    user = JSON.parse(
        sessionStorage.getItem('hafihub_user') || 'null'
    ) || {};
} catch {
    user = {};
}

if (!token || !user.id) {
    window.location.href = 'login.html';
}

// ELEMENTS
const profileForm = document.getElementById('profileForm');
const passwordForm = document.getElementById('passwordForm');
const businessForm = document.getElementById('businessForm');

const profileMessage = document.getElementById('profileMessage');
const passwordMessage = document.getElementById('passwordMessage');
const businessMessage = document.getElementById('businessMessage');
const pictureMessage = document.getElementById('pictureMessage');

const profilePicture = document.getElementById('settingsProfilePicture');
const pictureInput = document.getElementById('settingsPictureInput');

// API HELPER
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            ...(options.body instanceof FormData
                ? {}
                : { 'Content-Type': 'application/json' }),
            ...options.headers
        }
    });

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error('Server returned an invalid response.');
    }

    if (!response.ok || !data.success) {
        throw new Error(
            data.message ||
            data.errors?.[0]?.msg ||
            'Something went wrong.'
        );
    }

    return data;
}

// SHOW MESSAGE
function showMessage(element, message, success = true) {
    if (!element) return;

    element.textContent = message;
    element.className = success
        ? 'form-message success'
        : 'form-message error';
}

// LOAD USER INFORMATION
async function loadSettings() {
    try {
        const data = await apiRequest('/auth/me');

        user = {
            ...user,
            ...data.user
        };

        sessionStorage.setItem(
            'hafihub_user',
            JSON.stringify(user)
        );

        document.getElementById('fullName').value =
            user.full_name || '';

        document.getElementById('email').value =
            user.email || '';

        document.getElementById('phone').value =
            user.phone || '';

        document.getElementById('settingsProfileName').textContent =
            user.full_name || 'HafiHub User';

        document.getElementById('settingsProfileRole').textContent =
            user.role || 'User';

        document.getElementById('accountId').textContent =
            user.id || '-';

        document.getElementById('accountName').textContent =
            user.full_name || '-';

        document.getElementById('accountEmail').textContent =
            user.email || '-';

        document.getElementById('accountRole').textContent =
            user.role || '-';

        document.getElementById('accountStatus').textContent =
            user.is_active ? 'Active' : 'Inactive';

        // PROFILE PICTURE
        if (profilePicture) {
            profilePicture.src = user.profile_picture
                ? `${SERVER_URL}/${user.profile_picture}`
                : 'assets/images/default-avatar.png';

            profilePicture.onerror = () => {
                profilePicture.src = 'assets/images/default-avatar.png';
            };
        }
        

        // PROVIDER BUSINESS SETTINGS
        const businessTab = document.getElementById('businessTab');
        const businessSection = document.getElementById('businessSection');

        if (user.role === 'provider') {

            if (businessTab) {
                businessTab.style.display = 'block';
            }

            if (businessSection) {
                businessSection.style.display = '';
            }

            document.getElementById('businessName').value =
                user.business_name || '';

            document.getElementById('businessDescription').value =
                user.description || '';

            document.getElementById('province').value =
                user.province || '';

            document.getElementById('district').value =
                user.district || '';

            document.getElementById('sector').value =
                user.sector || '';

            document.getElementById('businessAddress').value =
                user.address || '';

        } else {

            if (businessTab) {
                businessTab.style.display = 'none';
            }

            if (businessSection) {
                businessSection.style.display = 'none';
            }
        }

    } catch (error) {
        console.error('Settings loading error:', error);
        alert(error.message);

        if (
            error.message.toLowerCase().includes('token') ||
            error.message.toLowerCase().includes('authentication') ||
            error.message.toLowerCase().includes('expired')
        ) {
            sessionStorage.removeItem('hafihub_token');
            sessionStorage.removeItem('hafihub_user');
            window.location.href = 'login.html';
        }
    }
}

// SETTINGS TABS
// SETTINGS TABS
document.addEventListener('DOMContentLoaded', () => {

    const tabs = document.querySelectorAll('.settings-tab');
    const sections = document.querySelectorAll('.settings-section');

    function openSection(sectionId, clickedTab) {

        const targetSection = document.getElementById(sectionId);

        if (!targetSection) {
            console.error('Section not found:', sectionId);
            return;
        }

        tabs.forEach(tab => {
            tab.classList.remove('active');
        });

        sections.forEach(section => {
            section.classList.remove('active');
        });

        clickedTab.classList.add('active');
        targetSection.classList.add('active');
    }

    tabs.forEach(tab => {

        tab.addEventListener('click', () => {

            const sectionId = tab.getAttribute('data-section');

            openSection(sectionId, tab);

        });

    });

});
// UPDATE PERSONAL PROFILE
if (profileForm) {

    profileForm.addEventListener('submit', async event => {

        event.preventDefault();

        const full_name =
            document.getElementById('fullName').value.trim();

        const phone =
            document.getElementById('phone').value.trim();

        if (!full_name) {
            showMessage(
                profileMessage,
                'Full name is required.',
                false
            );
            return;
        }

        try {

            const data = await apiRequest('/auth/profile', {
                method: 'PUT',
                body: JSON.stringify({
                    full_name,
                    phone
                })
            });

            user = {
                ...user,
                ...data.user
            };

            sessionStorage.setItem(
                'hafihub_user',
                JSON.stringify(user)
            );

            document.getElementById('settingsProfileName').textContent =
                user.full_name;

            document.getElementById('accountName').textContent =
                user.full_name;

            showMessage(
                profileMessage,
                data.message || 'Profile updated successfully.'
            );

        } catch (error) {

            showMessage(
                profileMessage,
                error.message,
                false
            );

        }

    });

}

// 🔒 CHANGE PASSWORD
if (passwordForm) {

    passwordForm.addEventListener('submit', async event => {

        event.preventDefault();

        const current_password =
            document.getElementById('currentPassword').value;

        const new_password =
            document.getElementById('newPassword').value;

        const confirmPassword =
            document.getElementById('confirmPassword').value;

        // CHECK EMPTY VALUES
        if (!current_password || !new_password || !confirmPassword) {

            showMessage(
                passwordMessage,
                'Please fill in all password fields.',
                false
            );

            return;
        }

        // CHECK PASSWORD LENGTH
        if (new_password.length < 8) {

            showMessage(
                passwordMessage,
                'New password must contain at least 8 characters.',
                false
            );

            return;
        }

        // CHECK PASSWORD MATCH
        if (new_password !== confirmPassword) {

            showMessage(
                passwordMessage,
                'New passwords do not match.',
                false
            );

            return;
        }

        // PREVENT SAME PASSWORD
        if (current_password === new_password) {

            showMessage(
                passwordMessage,
                'Your new password must be different from the current password.',
                false
            );

            return;
        }

        const submitButton = passwordForm.querySelector(
            'button[type="submit"]'
        );

        try {

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = 'Updating...';
            }

            showMessage(
                passwordMessage,
                'Updating your password...'
            );

            const data = await apiRequest('/auth/change-password', {
                method: 'PUT',
                body: JSON.stringify({
                    current_password,
                    new_password
                })
            });

            passwordForm.reset();

            showMessage(
                passwordMessage,
                data.message || 'Password changed successfully.'
            );

        } catch (error) {

            showMessage(
                passwordMessage,
                error.message,
                false
            );

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = 'Update Password';
            }

        }

    });

}

// UPDATE BUSINESS PROFILE
if (businessForm) {

    businessForm.addEventListener('submit', async event => {

        event.preventDefault();

        const business = {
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

            const data = await apiRequest('/auth/business-profile', {
                method: 'PUT',
                body: JSON.stringify(business)
            });

            user = {
                ...user,
                ...data.business
            };

            sessionStorage.setItem(
                'hafihub_user',
                JSON.stringify(user)
            );

            showMessage(
                businessMessage,
                data.message || 'Business profile updated successfully.'
            );

        } catch (error) {

            showMessage(
                businessMessage,
                error.message,
                false
            );

        }

    });

}

// CHANGE PROFILE PICTURE
if (pictureInput) {

    pictureInput.addEventListener('change', async () => {

        const file = pictureInput.files[0];

        if (!file) return;

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!allowedTypes.includes(file.type)) {

            showMessage(
                pictureMessage,
                'Only JPG, PNG and WEBP images are allowed.',
                false
            );

            pictureInput.value = '';
            return;
        }

if (file.size >= 999 * 1024 * 1024) {

    showMessage(
        pictureMessage,
        'Image must be less than 999MB.',
        false
    );

    pictureInput.value = '';
    return;
}
        const formData = new FormData();

        formData.append('profile_picture', file);

        try {

            showMessage(
                pictureMessage,
                'Uploading photo...'
            );

            const data = await apiRequest('/users/profile-picture', {
                method: 'POST',
                body: formData
            });

            user.profile_picture = data.profile_picture;

            sessionStorage.setItem(
                'hafihub_user',
                JSON.stringify(user)
            );

           if (profilePicture && data.profile_picture) {
    profilePicture.src =
        `${SERVER_URL}/${data.profile_picture}?t=${Date.now()}`;
}

            showMessage(
                pictureMessage,
                'Profile picture updated successfully.'
            );

        } catch (error) {

            showMessage(
                pictureMessage,
                error.message,
                false
            );

        } finally {

            pictureInput.value = '';

        }

    });

}

// LOGOUT
const logoutBtn = document.getElementById('logoutBtn');

if (logoutBtn) {

    logoutBtn.addEventListener('click', () => {

        sessionStorage.removeItem('hafihub_token');
        sessionStorage.removeItem('hafihub_user');

        window.location.href = 'login.html';

    });

}

// INITIALIZE
loadSettings();