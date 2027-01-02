
const API_URL = 'https://hafihub-service.onrender.com/api';

const token = sessionStorage.getItem('hafihub_token');

let user = {};

try {
    user = JSON.parse(
        sessionStorage.getItem('hafihub_user') || 'null'
    ) || {};
} catch (error) {
    user = {};
}

// ======================================
// CHECK LOGIN
// ======================================

if (!token || !user.role) {
    window.location.href = 'login.html';
}

// ======================================
// HTML ELEMENTS
// ======================================

const welcomeUser = document.getElementById('welcomeUser');
const dashboardTitle = document.getElementById('dashboardTitle');
const dashboardStats = document.getElementById('dashboardStats');
const recentBookings = document.getElementById('recentBookings');
const dashboardActions = document.getElementById('dashboardActions');
const dashboardDescription = document.getElementById('dashboardDescription');

// ======================================
// WELCOME USER
// ======================================

if (welcomeUser) {
    welcomeUser.textContent =
        `Welcome ${user.full_name || user.name || 'User'}`;
}

// ======================================
// LOGOUT
// ======================================

const logoutBtn = document.getElementById('logoutBtn');

if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('hafihub_token');
        sessionStorage.removeItem('hafihub_user');

        window.location.href = 'login.html';
    });
}

// ======================================
// DISPLAY ACTIONS BASED ON ROLE
// ======================================

function showDashboardActions() {

    if (!dashboardActions) return;

    const messagesButton = `
        <a href="messages.html" class="primary-btn">
            💬 Messages
            <span id="dashboardUnreadCount">0</span>
        </a>
    `;

    if (user.role === 'customer') {

        dashboardActions.innerHTML = `
            <a href="search.html" class="primary-btn">
                Search Services
            </a>

            <a href="bookings.html" class="primary-btn">
                My Bookings
            </a>

            <a href="notifications.html" class="primary-btn">
                🔔 Notifications
            </a>

            ${messagesButton}
        `;

        dashboardDescription.textContent =
            'Find services, make bookings, chat with providers and manage your activities.';

    } else if (user.role === 'provider') {

        dashboardActions.innerHTML = `
            <a href="my-services.html" class="primary-btn">
                My Services
            </a>

            <a href="bookings.html" class="primary-btn">
                My Bookings
            </a>

            <a href="notifications.html" class="primary-btn">
                🔔 Notifications
            </a>

            ${messagesButton}
        `;

        dashboardDescription.textContent =
            'Manage your services, customer bookings and messages.';

    } else if (user.role === 'admin') {

        dashboardActions.innerHTML = `
            <a href="admin.html" class="primary-btn">
                Admin Panel
            </a>

            <a href="bookings.html" class="primary-btn">
                My Bookings
            </a>

            <a href="notifications.html" class="primary-btn">
                🔔 Notifications
            </a>

            ${messagesButton}
        `;

        dashboardDescription.textContent =
            'Manage the HafiHub platform and communicate with users.';
    }
}

// ======================================
// LOAD DASHBOARD
// ======================================

async function loadDashboard() {

    let endpoint = '';

    if (user.role === 'customer') {

        endpoint = '/dashboard/customer';

        dashboardTitle.textContent = 'Customer Dashboard';

    } else if (user.role === 'provider') {

        endpoint = '/dashboard/provider';

        dashboardTitle.textContent = 'Provider Dashboard';

    } else if (user.role === 'admin') {

        window.location.href = 'admin.html';
        return;

    } else {

        dashboardStats.innerHTML =
            '<p>Unknown account role.</p>';

        return;
    }

    try {

        const response = await fetch(
            `${API_URL}${endpoint}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || 'Dashboard loading failed.'
            );
        }

        const stats = data.dashboard;

        if (user.role === 'customer') {

            showCustomerStats(stats);

            showRecentBookings(
                stats.recent_bookings || []
            );

        } else if (user.role === 'provider') {

            showProviderStats(stats);

            showRecentBookings(
                stats.recent_bookings || []
            );
        }

    } catch (error) {

        console.error('Dashboard error:', error);

        dashboardStats.innerHTML = `
            <p class="error-message">
                ${escapeHTML(error.message)}
            </p>
        `;
    }
}

// ======================================
// STATISTICS CARD
// ======================================

function createStatCard(title, value) {

    return `
        <div class="service-card">
            <h3>${escapeHTML(title)}</h3>
            <p class="stat-number">
                ${Number(value || 0)}
            </p>
        </div>
    `;
}

// ======================================
// CUSTOMER STATISTICS
// ======================================

function showCustomerStats(stats) {

    const b = stats.bookings || {};
    const r = stats.reviews || {};

    dashboardStats.innerHTML =

        createStatCard('Total Bookings', b.total_bookings) +

        createStatCard('Pending', b.pending_bookings) +

        createStatCard('Confirmed', b.confirmed_bookings) +

        createStatCard('Completed', b.completed_bookings) +

        createStatCard('My Reviews', r.total_reviews) +

        createStatCard('Average Rating', r.average_rating);
}

// ======================================
// PROVIDER STATISTICS
// ======================================

function showProviderStats(stats) {

    const s = stats.services || {};
    const b = stats.bookings || {};
    const r = stats.reviews || {};

    dashboardStats.innerHTML =

        createStatCard('Total Services', s.total_services) +

        createStatCard('Approved Services', s.approved_services) +

        createStatCard('Pending Services', s.pending_services) +

        createStatCard('Total Bookings', b.total_bookings) +

        createStatCard('Completed Bookings', b.completed_bookings) +

        createStatCard('Average Rating', r.average_rating);
}

// ======================================
// RECENT BOOKINGS
// ======================================

function showRecentBookings(bookings) {

    if (!recentBookings) return;

    if (!bookings.length) {

        recentBookings.innerHTML =
            '<p>No bookings yet.</p>';

        return;
    }

    recentBookings.innerHTML = bookings.map(booking => `

        <div class="service-card">

            <h3>
                ${escapeHTML(booking.service_title)}
            </h3>

            <p>
                Customer/Provider:
                ${escapeHTML(
                    booking.customer_name ||
                    booking.provider_name ||
                    'N/A'
                )}
            </p>

            <p>
                Date:
                ${escapeHTML(booking.booking_date)}
            </p>

            <p>
                Status:
                ${escapeHTML(booking.status)}
            </p>

        </div>

    `).join('');
}

// ======================================
// ESCAPE HTML
// ======================================

function escapeHTML(value) {

    return String(value ?? '').replace(/[&<>"']/g, char => ({

        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'

    })[char]);
}

// ======================================
// NOTIFICATION BADGE
// ======================================

async function loadNotificationBadge() {

    const badge =
        document.getElementById('notificationBadge');

    if (!badge) return;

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
            throw new Error(
                data.message || 'Failed to load notifications'
            );
        }

        const notifications =
            data.notifications || [];

        const unread = notifications.filter(
            item => Number(item.is_read) === 0
        ).length;

        badge.textContent = unread;

        badge.style.display =
            unread > 0 ? 'inline-flex' : 'none';

    } catch (error) {

        console.error('Notification badge error:', error);
    }
}

// ======================================
// MESSAGES UNREAD BADGE
// ======================================

async function loadMessageBadge() {

    try {

        const response = await fetch(
            `${API_URL}/messages/unread-count`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message);
        }

        const count = Number(data.unread_count) || 0;

        const badges = [
            document.getElementById('navUnreadCount'),
            document.getElementById('dashboardUnreadCount')
        ];

        badges.forEach(badge => {

            if (!badge) return;

            badge.textContent = count;

            badge.style.display =
                count > 0 ? 'inline-flex' : 'none';
        });

    } catch (error) {

        console.error('Message badge error:', error);
    }
}

// ======================================
// START DASHBOARD
// ======================================

showDashboardActions();

loadDashboard();

loadNotificationBadge();

loadMessageBadge();

setInterval(loadMessageBadge, 10000);
