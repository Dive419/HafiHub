
const API_URL = 'https://hafihub-service.onrender.com/api';

const token = sessionStorage.getItem('hafihub_token');

const bookingDetails = document.getElementById('bookingDetails');
const bookingMessage = document.getElementById('bookingMessage');

// Escape HTML to prevent unsafe content
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

// Display messages
function showMessage(message, isError = false) {
    if (!bookingMessage) return;

    bookingMessage.textContent = message;
    bookingMessage.style.color = isError ? 'red' : 'green';
}

// Load booking details
async function loadBookingDetails() {

    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const bookingId = params.get('id');

    if (!bookingId || !/^\d+$/.test(bookingId)) {
        bookingDetails.textContent = 'Invalid booking ID.';
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/bookings/${encodeURIComponent(bookingId)}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || 'Failed to load booking details.'
            );
        }

        const booking = data.booking;

        const user = JSON.parse(
            sessionStorage.getItem('hafihub_user') || '{}'
        );

        const isProvider = user.role === 'provider';

        const bookingDate = booking.booking_date
            ? new Date(booking.booking_date).toLocaleString()
            : 'Not provided';

        bookingDetails.innerHTML = `
            <section class="booking-card">

                <h2>${escapeHTML(booking.service_title || 'Service')}</h2>

                <p>
                    <strong>Booking ID:</strong>
                    ${escapeHTML(booking.id)}
                </p>

                <p>
                    <strong>Category:</strong>
                    ${escapeHTML(booking.category_name || 'N/A')}
                </p>

                <p>
                    <strong>Description:</strong>
                    ${escapeHTML(booking.service_description || 'N/A')}
                </p>

                <hr>

                <p>
                    <strong>Booking Date:</strong>
                    ${escapeHTML(bookingDate)}
                </p>

                <p>
                    <strong>Location:</strong>
                    ${escapeHTML(booking.location || 'N/A')}
                </p>

                <p>
                    <strong>Notes:</strong>
                    ${escapeHTML(booking.notes || 'No notes')}
                </p>

                <p>
                    <strong>Status:</strong>
                    <span class="booking-status">
                        ${escapeHTML(booking.status || 'Unknown')}
                    </span>
                </p>

                <hr>

                <h3>
                    ${isProvider
                        ? 'Customer Information'
                        : 'Provider Information'}
                </h3>

                <p>
                    <strong>Name:</strong>
                    ${escapeHTML(
                        isProvider
                            ? booking.customer_name
                            : booking.provider_name
                    ) || 'N/A'}
                </p>

                <p>
                    <strong>Business:</strong>
                    ${escapeHTML(booking.business_name || 'N/A')}
                </p>

                <p>
                    <strong>Phone:</strong>
                    ${escapeHTML(
                        isProvider
                            ? booking.customer_phone
                            : booking.provider_phone
                    ) || 'N/A'}
                </p>

                <p>
                    <strong>Price:</strong>
                    ${escapeHTML(booking.price ?? 'N/A')}
                    (${escapeHTML(booking.price_type || 'N/A')})
                </p>

            </section>
        `;

    } catch (error) {
        console.error('Booking details error:', error);

        showMessage(error.message, true);

        bookingDetails.textContent =
            'Unable to load booking details.';
    }
}

loadBookingDetails();
