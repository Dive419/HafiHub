
const API_URL = 'https://hafihub-service.onrender.com/api';

const token = sessionStorage.getItem('hafihub_token');

let currentUser = null;

try {
    currentUser = JSON.parse(
        sessionStorage.getItem('hafihub_user') || 'null'
    );
} catch {
    currentUser = null;
}

const pendingServices = document.getElementById('pendingServices');
const adminMessage = document.getElementById('adminMessage');
const adminStatistics = document.getElementById('adminStatistics');

// ======================================
// AUTHENTICATION
// ======================================

if (!token || !currentUser || currentUser.role !== 'admin') {
    window.location.replace('login.html');
} else {
    initializeAdminPanel();
}

function initializeAdminPanel() {
    loadPendingServices();
    loadAdminStatistics();
    loadAdminUsers();
    loadAdminBookings();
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
// REFRESH
// ======================================

const refreshBtn = document.getElementById('refreshBtn');

if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
        loadPendingServices();
        loadAdminStatistics();
        loadAdminUsers();
        loadAdminBookings();
    });
}

// ======================================
// LOAD PENDING SERVICES
// ======================================

async function loadPendingServices() {
    if (!pendingServices) return;

    pendingServices.innerHTML = '<p>Loading services...</p>';

    try {
        const response = await fetch(
            `${API_URL}/admin/services/pending`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not load services.');
        }

        if (!data.services || data.services.length === 0) {
            pendingServices.innerHTML =
                '<p>No pending services available.</p>';
            return;
        }

        pendingServices.innerHTML = data.services.map(service => `
            <article class="service-card">

                <h3>${escapeHTML(service.title)}</h3>

                <p>${escapeHTML(service.description)}</p>

                <p><strong>Category:</strong>
                    ${escapeHTML(service.category_name)}
                </p>

                <p><strong>Provider:</strong>
                    ${escapeHTML(service.provider_name)}
                </p>

                <p><strong>Business:</strong>
                    ${escapeHTML(service.business_name)}
                </p>

                <p><strong>Email:</strong>
                    ${escapeHTML(service.provider_email)}
                </p>

                <p><strong>Price:</strong>
                    ${escapeHTML(String(service.price))} RWF
                </p>

                <p><strong>Location:</strong>
                    ${escapeHTML(service.district || '')},
                    ${escapeHTML(service.province || '')}
                </p>

                <p><strong>Status:</strong>
                    <span class="status pending">Pending</span>
                </p>

                <div class="admin-actions">
                    <button
                        class="approve-btn"
                        data-id="${Number(service.id)}"
                        data-status="approved">
                        Approve
                    </button>

                    <button
                        class="reject-btn"
                        data-id="${Number(service.id)}"
                        data-status="rejected">
                        Reject
                    </button>
                </div>

            </article>
        `).join('');

    } catch (error) {
        pendingServices.innerHTML = '';
        showMessage(error.message, 'red');
        console.error('Pending services error:', error);
    }
}

// ======================================
// LOAD ADMIN STATISTICS
// ======================================

async function loadAdminStatistics() {
    if (!adminStatistics) return;

    adminStatistics.innerHTML = '<p>Loading statistics...</p>';

    try {
        const response = await fetch(
            `${API_URL}/admin/statistics`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || 'Could not load statistics.'
            );
        }

        const stats = data.statistics;

        if (!stats) {
            throw new Error('Statistics data is missing.');
        }

        const cards = [
            ['Total Users', stats.users?.total_users],
            ['Customers', stats.users?.total_customers],
            ['Providers', stats.users?.total_providers],
            ['Active Users', stats.users?.active_users],
            ['Total Services', stats.services?.total_services],
            ['Pending Services', stats.services?.pending_services],
            ['Approved Services', stats.services?.approved_services],
            ['Rejected Services', stats.services?.rejected_services],
            ['Total Bookings', stats.bookings?.total_bookings],
            ['Pending Bookings', stats.bookings?.pending_bookings],
            ['Completed Bookings', stats.bookings?.completed_bookings],
            ['Total Reviews', stats.reviews?.total_reviews],
            ['Average Rating', stats.reviews?.average_rating]
        ];

        adminStatistics.innerHTML = cards.map(([title, value]) => `
            <article class="service-card">
                <h3>${escapeHTML(title)}</h3>
                <p class="stat-number">
                    ${escapeHTML(String(value ?? 0))}
                </p>
            </article>
        `).join('');

    } catch (error) {
        console.error('Statistics error:', error);

        adminStatistics.innerHTML = `
            <p class="error-message">
                ${escapeHTML(error.message)}
            </p>
        `;
    }
}

// ======================================
// APPROVE / REJECT SERVICES
// ======================================

if (pendingServices) {
    pendingServices.addEventListener('click', async (event) => {
        const button = event.target.closest('button[data-status]');

        if (!button) return;

        const serviceId = button.dataset.id;
        const status = button.dataset.status;

        const action = status === 'approved' ? 'approve' : 'reject';

        if (!confirm(`Are you sure you want to ${action} this service?`)) {
            return;
        }

        button.disabled = true;
        button.textContent = 'Processing...';

        try {
            const response = await fetch(
                `${API_URL}/admin/services/${serviceId}/status`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ status })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Action failed.');
            }

            showMessage(data.message, 'green');

            await loadPendingServices();
            await loadAdminStatistics();

        } catch (error) {
            showMessage(error.message, 'red');
            button.disabled = false;
            button.textContent =
                status === 'approved' ? 'Approve' : 'Reject';
        }
    });
}

// ======================================
// LOAD ALL USERS
// ======================================

async function loadAdminUsers() {
    const usersContainer = document.getElementById('adminUsers');

    if (!usersContainer) return;

    usersContainer.innerHTML = '<p>Loading users...</p>';

    try {
        const response = await fetch(`${API_URL}/admin/users`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not load users.');
        }

        if (!data.users || data.users.length === 0) {
            usersContainer.innerHTML = '<p>No users found.</p>';
            return;
        }

        usersContainer.innerHTML = data.users.map(user => {
            const active = Number(user.is_active) === 1;
            const isCurrentAdmin =
                Number(user.id) === Number(currentUser.id);

            return `
                <article class="service-card admin-user-card">

                    <h3>${escapeHTML(user.full_name)}</h3>

                    <p><strong>User ID:</strong> ${Number(user.id)}</p>

                    <p><strong>Email:</strong>
                        ${escapeHTML(user.email)}
                    </p>

                    <p><strong>Phone:</strong>
                        ${escapeHTML(user.phone || 'Not provided')}
                    </p>

                    <p><strong>Role:</strong>
                        ${escapeHTML(user.role)}
                    </p>

                    <p><strong>Account:</strong>
                        <span class="status-badge ${
                            active ? 'status-approved' : 'status-rejected'
                        }">
                            ${active ? 'Active' : 'Inactive'}
                        </span>
                    </p>

                    ${
                        isCurrentAdmin
                        ? '<p><strong>Your current admin account</strong></p>'
                        : `
                            <button
                                class="user-status-btn ${
                                    active ? 'deactivate-btn' : 'activate-btn'
                                }"
                                data-user-id="${Number(user.id)}"
                                data-active="${active ? 'true' : 'false'}">

                                ${active
                                    ? 'Deactivate Account'
                                    : 'Activate Account'}
                            </button>
                        `
                    }

                </article>
            `;
        }).join('');

    } catch (error) {
        console.error('Load users error:', error);

        usersContainer.innerHTML = `
            <p class="error-message">
                ${escapeHTML(error.message)}
            </p>
        `;
    }
}

// ======================================
// ACTIVATE / DEACTIVATE USERS
// ======================================

document.addEventListener('click', async (event) => {
    const button = event.target.closest('.user-status-btn');

    if (!button) return;

    const userId = button.dataset.userId;
    const currentlyActive = button.dataset.active === 'true';
    const newStatus = !currentlyActive;

    const confirmed = confirm(
        newStatus
            ? 'Are you sure you want to activate this account?'
            : 'Are you sure you want to deactivate this account?'
    );

    if (!confirmed) return;

    button.disabled = true;

    try {
        const response = await fetch(
            `${API_URL}/admin/users/${userId}/status`,
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    is_active: newStatus
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not update account.');
        }

        alert(data.message);

        await loadAdminUsers();
        await loadAdminStatistics();

    } catch (error) {
        alert(error.message);
        button.disabled = false;
    }
});

// ======================================
// LOAD ALL BOOKINGS
// ======================================

// ======================================
// LOAD ALL BOOKINGS + SEARCH + FILTER
// ======================================

let allAdminBookings = [];

async function loadAdminBookings() {
    const bookingsContainer = document.getElementById('adminBookings');
    const bookingCount = document.getElementById('bookingCount');

    if (!bookingsContainer) return;

    bookingsContainer.innerHTML = '<p>Loading bookings...</p>';

    try {
        const response = await fetch(`${API_URL}/admin/bookings`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Failed to load bookings.');
        }

        allAdminBookings = data.bookings || [];

        displayAdminBookings(allAdminBookings);

    } catch (error) {
        console.error('Admin bookings error:', error);

        bookingsContainer.innerHTML = `
            <p class="error-message">
                ${escapeHTML(error.message)}
            </p>
        `;

        if (bookingCount) {
            bookingCount.textContent = 'Could not load bookings.';
        }
    }
}

// DISPLAY BOOKINGS

function displayAdminBookings(bookings) {
    const container = document.getElementById('adminBookings');
    const count = document.getElementById('bookingCount');

    if (!container) return;

    if (count) {
        count.textContent = `Showing ${bookings.length} booking(s)`;
    }

    if (bookings.length === 0) {
        container.innerHTML = '<p>No matching bookings found.</p>';
        return;
    }

    container.innerHTML = bookings.map(booking => `
        <article class="service-card admin-booking-card">

            <h3>${escapeHTML(booking.service_title)}</h3>

            <p><strong>Booking ID:</strong> #${Number(booking.id)}</p>

            <p><strong>Customer:</strong>
                ${escapeHTML(booking.customer_name)}
            </p>

            <p><strong>Customer Email:</strong>
                ${escapeHTML(booking.customer_email)}
            </p>

            <p><strong>Provider:</strong>
                ${escapeHTML(booking.provider_name)}
            </p>

            <p><strong>Provider Email:</strong>
                ${escapeHTML(booking.provider_email)}
            </p>

            <p><strong>Date:</strong>
                ${escapeHTML(String(booking.booking_date))}
            </p>

            <p><strong>Location:</strong>
                ${escapeHTML(booking.location)}
            </p>

            <p><strong>Price:</strong>
                ${escapeHTML(String(booking.price))} RWF
            </p>

            <p><strong>Status:</strong>
                <span class="status-badge status-${escapeHTML(booking.status)}">
                    ${escapeHTML(booking.status)}
                </span>
            </p>

            <p><strong>Notes:</strong>
                ${escapeHTML(booking.notes || 'No notes')}
            </p>

        </article>
    `).join('');
}

// FILTER BOOKINGS

function filterAdminBookings() {
    const searchInput = document.getElementById('bookingSearch');
    const statusFilter = document.getElementById('bookingStatusFilter');

    if (!searchInput || !statusFilter) return;

    const search = searchInput.value.trim().toLowerCase();
    const status = statusFilter.value;

    const filtered = allAdminBookings.filter(booking => {

        const searchableText = [
            booking.id,
            booking.service_title,
            booking.customer_name,
            booking.customer_email,
            booking.provider_name,
            booking.provider_email,
            booking.location
        ].join(' ').toLowerCase();

        const matchesSearch = searchableText.includes(search);

        const matchesStatus =
            status === 'all' || booking.status === status;

        return matchesSearch && matchesStatus;
    });

    displayAdminBookings(filtered);
}

// SEARCH EVENTS

const bookingSearch = document.getElementById('bookingSearch');
const bookingStatusFilter = document.getElementById('bookingStatusFilter');

if (bookingSearch) {
    bookingSearch.addEventListener('input', filterAdminBookings);
}

if (bookingStatusFilter) {
    bookingStatusFilter.addEventListener('change', filterAdminBookings);
}
// ======================================
// HTML SECURITY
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
