const API_URL = 'https://hafihub-service.onrender.com/api';

const token = sessionStorage.getItem('hafihub_token');

let user = {};

try {
    user = JSON.parse(sessionStorage.getItem('hafihub_user')) || {};
} catch (error) {
    user = {};
}

const bookingsList = document.getElementById('bookingsList');
const bookingsTitle = document.getElementById('bookingsTitle');
const bookingsDescription = document.getElementById('bookingsDescription');
const logoutBtn = document.getElementById('logoutBtn');

// CHECK LOGIN
if (!token || !user.role) {
    window.location.href = 'login.html';
}

// LOGOUT
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('hafihub_token');
        sessionStorage.removeItem('hafihub_user');
        window.location.href = 'login.html';
    });
}

// LOAD BOOKINGS
async function loadBookings() {
    bookingsList.innerHTML = '<p>Loading bookings...</p>';

    let endpoint = '';

    if (user.role === 'customer') {
        endpoint = '/bookings/my-bookings';

        bookingsTitle.textContent = 'My Bookings';
        bookingsDescription.textContent =
            'View the services you have requested.';

    } else if (user.role === 'provider') {
        endpoint = '/bookings/provider';

        bookingsTitle.textContent = 'Booking Requests';
        bookingsDescription.textContent =
            'Manage requests received from customers.';

    } else {
        bookingsList.textContent =
            'This page is not available for your account role.';
        return;
    }

    try {
        const response = await fetch(API_URL + endpoint, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not load bookings.');
        }

        displayBookings(data.bookings || []);

    } catch (error) {
        console.error('Booking error:', error);

        bookingsList.innerHTML = `
            <p class="error-message">
                ${escapeHTML(error.message)}
            </p>
            <button class="primary-btn" onclick="loadBookings()">
                Try Again
            </button>
        `;
    }
}

// DISPLAY BOOKINGS
function displayBookings(bookings) {
    if (!bookings.length) {
        bookingsList.innerHTML = `
            <div class="booking-card">
                <h3>No bookings found</h3>
                <p>You have no bookings yet.</p>
                <a href="index.html" class="primary-btn">
                    Explore Services
                </a>
            </div>
        `;
        return;
    }

    bookingsList.innerHTML = bookings.map(booking => {

        const personName = user.role === 'customer'
            ? booking.provider_name
            : booking.customer_name;

        const phone = user.role === 'customer'
            ? booking.provider_phone
            : booking.customer_phone;

        const status = String(booking.status || 'pending').toLowerCase();

        return `
            <div class="booking-card">

                <h3>${escapeHTML(booking.service_title || 'Service')}</h3>

                <p>
                    <strong>${user.role === 'customer' ? 'Provider' : 'Customer'}:</strong>
                    ${escapeHTML(personName || 'Not provided')}
                </p>

                <p>
                    <strong>Phone:</strong>
                    ${escapeHTML(phone || 'Not provided')}
                </p>

                <p>
                    <strong>Date:</strong>
                    ${escapeHTML(booking.booking_date || 'Not provided')}
                </p>

                <p>
                    <strong>Location:</strong>
                    ${escapeHTML(booking.location || 'Not provided')}
                </p>

                <p>
                    <strong>Notes:</strong>
                    ${escapeHTML(booking.notes || 'No notes')}
                </p>

                <p>
                    <strong>Price:</strong>
                    ${escapeHTML(String(booking.price ?? 'Not provided'))}
                </p>

                <p>
                    <strong>Status:</strong>
                    <span class="booking-status status-${escapeHTML(status)}">
                        ${escapeHTML(status)}
                    </span>
                </p>

                <a href="booking-details.html?id=${encodeURIComponent(booking.id)}">
                    View Details
                </a>

                ${user.role === 'provider'
                    ? getProviderActions(booking)
                    : ''
                }

            </div>
        `;
    }).join('');
}

// PROVIDER ACTIONS
function getProviderActions(booking) {
    const id = Number(booking.id);

    if (!Number.isInteger(id) || id <= 0) return '';

    if (booking.status === 'pending') {
        return `
            <button class="primary-btn"
                onclick="updateBookingStatus(${id}, 'confirmed')">
                Confirm
            </button>

            <button class="danger-btn"
                onclick="updateBookingStatus(${id}, 'rejected')">
                Reject
            </button>
        `;
    }

    if (booking.status === 'confirmed') {
        return `
            <button class="primary-btn"
                onclick="updateBookingStatus(${id}, 'completed')">
                Mark Completed
            </button>
        `;
    }

    return '';
}

// UPDATE BOOKING STATUS
async function updateBookingStatus(bookingId, status) {
    if (!window.confirm(`Are you sure you want to mark this booking as ${status}?`)) {
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/bookings/${bookingId}/status`,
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
            throw new Error(data.message || 'Could not update booking.');
        }

        alert(data.message || 'Booking updated successfully.');

        await loadBookings();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

// ESCAPE HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

// START
if (token && user.role) {
    loadBookings();
}
