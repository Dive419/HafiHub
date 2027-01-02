
const API_URL = 'https://hafihub-service.onrender.com/api';
const token = sessionStorage.getItem('hafihub_token');

const notificationsList =
    document.getElementById('notificationsList');

const markAllReadBtn =
    document.getElementById('markAllReadBtn');

const logoutBtn =
    document.getElementById('logoutBtn');

if (!token) {
    window.location.href = 'login.html';
}

logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem('hafihub_token');
    sessionStorage.removeItem('hafihub_user');
    window.location.href = 'login.html';
});

// Escape text before displaying it
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

// Load notifications
async function loadNotifications() {
    try {
        const response = await fetch(
            `${API_URL}/notifications`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Failed to load notifications.');
        }

        const notifications = data.notifications || [];

        if (notifications.length === 0) {
            notificationsList.innerHTML =
                '<p>You have no notifications yet.</p>';
            return;
        }

        notificationsList.innerHTML = notifications.map(notification => `
            <div class="notification-card ${notification.is_read ? 'read' : 'unread'}">

                <h3>${escapeHTML(notification.title)}</h3>

                <p>${escapeHTML(notification.message)}</p>

                <small>
                    ${escapeHTML(notification.created_at)}
                </small>

                ${
                    Number(notification.is_read) === 0
                    ? `<button class="primary-btn"
                        onclick="markAsRead(${Number(notification.id)})">
                        Mark as Read
                       </button>`
                    : '<span class="read-label">Read</span>'
                }

            </div>
        `).join('');

    } catch (error) {
        console.error(error);

        notificationsList.innerHTML = `
            <p class="error-message">
                ${escapeHTML(error.message)}
            </p>
        `;
    }
}

// Mark one notification as read
async function markAsRead(id) {
    try {
        const response = await fetch(
            `${API_URL}/notifications/${id}/read`,
            {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not update notification.');
        }

        loadNotifications();

    } catch (error) {
        alert(error.message);
    }
}

// Mark all as read
markAllReadBtn.addEventListener('click', async () => {
    try {
        const response = await fetch(
            `${API_URL}/notifications/read-all`,
            {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not update notifications.');
        }

        loadNotifications();

    } catch (error) {
        alert(error.message);
    }
});

// Start
if (token) {
    loadNotifications();
}
