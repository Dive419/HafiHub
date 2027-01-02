const API_URL = 'https://hafihub-service.onrender.com/api';

// ======================================
// 1. AUTHENTICATION
// ======================================

const token = sessionStorage.getItem('hafihub_token');

let user = {};

try {
    user = JSON.parse(sessionStorage.getItem('hafihub_user')) || {};
} catch (error) {
    user = {};
}

const bookingForm = document.getElementById('bookingForm');
const serviceSelect = document.getElementById('service_id');
const bookingMessage = document.getElementById('bookingMessage');
const submitBtn = document.getElementById('submitBtn');
const logoutBtn = document.getElementById('logoutBtn');
const bookingDateInput = document.getElementById('booking_date');

if (!token || user.role !== 'customer') {
    alert('Please login as a customer to book a service.');
    window.location.href = 'login.html';
}

// ======================================
// 2. LOGOUT
// ======================================

if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('hafihub_token');
        sessionStorage.removeItem('hafihub_user');

        window.location.href = 'login.html';
    });
}

// ======================================
// 3. SET MINIMUM BOOKING DATE
// ======================================

if (bookingDateInput) {
    const now = new Date();

    // Format: YYYY-MM-DDTHH:MM
    const localDate = new Date(
        now.getTime() - now.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 16);

    bookingDateInput.min = localDate;
}

// ======================================
// 4. SHOW MESSAGE
// ======================================

function showMessage(message, color = 'red') {
    bookingMessage.textContent = message;
    bookingMessage.style.color = color;
}

// ======================================
// 5. LOAD APPROVED SERVICES
// ======================================

async function loadServices() {
    serviceSelect.innerHTML = `
        <option value="">Loading services...</option>
    `;

    try {
        const response = await fetch(`${API_URL}/services`);

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || 'Could not load services.'
            );
        }

        const services = data.services || [];

        if (services.length === 0) {
            serviceSelect.innerHTML = `
                <option value="">No approved services available</option>
            `;

            return;
        }

        serviceSelect.innerHTML = `
            <option value="">Choose a service</option>
        `;

        services.forEach(service => {
            const option = document.createElement('option');

            option.value = service.id;

            option.textContent =
                `${service.title} - ${service.price} (${service.price_type})`;

            serviceSelect.appendChild(option);
        });

    } catch (error) {
        console.error('Load services error:', error);

        serviceSelect.innerHTML = `
            <option value="">Failed to load services</option>
        `;

        showMessage(error.message);
    }
}

// ======================================
// 6. SUBMIT BOOKING
// ======================================

if (bookingForm) {
    bookingForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const service_id = serviceSelect.value;
        const dateValue = bookingDateInput.value;
        const location = document
            .getElementById('location')
            .value.trim();

        const notes = document
            .getElementById('notes')
            .value.trim();

        // Check required fields
        if (!service_id || !dateValue || !location) {
            showMessage('Please fill in all required fields.');
            return;
        }

        // Check booking date
        const selectedDate = new Date(dateValue);

        if (Number.isNaN(selectedDate.getTime())) {
            showMessage('Please select a valid booking date.');
            return;
        }

        if (selectedDate.getTime() <= Date.now()) {
            showMessage('Please select a future date and time.');
            return;
        }

        // Convert date to MySQL DATETIME format
        const booking_date = dateValue.replace('T', ' ') + ':00';

        // Disable button while submitting
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';

        showMessage('Submitting your booking...', '#2563eb');

        try {
            const response = await fetch(`${API_URL}/bookings`, {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },

                body: JSON.stringify({
                    service_id: Number(service_id),
                    booking_date,
                    location,
                    notes
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || 'Booking could not be submitted.'
                );
            }

            showMessage(
                'Booking submitted successfully! Redirecting...',
                'green'
            );

            bookingForm.reset();

            // Restore minimum date after reset
            if (bookingDateInput) {
                const now = new Date();

                bookingDateInput.min = new Date(
                    now.getTime() - now.getTimezoneOffset() * 60000
                ).toISOString().slice(0, 16);
            }

            setTimeout(() => {
                window.location.href = 'bookings.html';
            }, 1500);

        } catch (error) {
            console.error('Booking error:', error);

            showMessage(error.message || 'Something went wrong.');

        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Booking';
        }
    });
}

// ======================================
// 7. START
// ======================================

if (token && user.role === 'customer') {
    loadServices();
}