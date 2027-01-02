
const API_URL = 'https://hafihub-service.onrender.com/api';

const token = sessionStorage.getItem('hafihub_token');
const user = JSON.parse(
    sessionStorage.getItem('hafihub_user') || 'null'
);

const serviceForm = document.getElementById('serviceForm');
const serviceMessage = document.getElementById('serviceMessage');
const servicesContainer = document.getElementById('myServicesContainer');

// Protect this page
if (!token || !user || user.role !== 'provider') {
    window.location.href = 'login.html';
}

// Logout
document.getElementById('logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem('hafihub_token');
    sessionStorage.removeItem('hafihub_user');
    window.location.href = 'login.html';
});

// ADD SERVICE
serviceForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const serviceData = {
        title: document.getElementById('title').value.trim(),
        category_id: Number(document.getElementById('category_id').value),
        description: document.getElementById('description').value.trim(),
        price: Number(document.getElementById('price').value),
        price_type: document.getElementById('price_type').value,
        province: document.getElementById('province').value.trim(),
        district: document.getElementById('district').value.trim()
    };

    if (
        !serviceData.title ||
        !serviceData.description ||
        !Number.isInteger(serviceData.category_id) ||
        serviceData.category_id < 1 ||
        !Number.isFinite(serviceData.price) ||
        serviceData.price < 0
    ) {
        serviceMessage.textContent = 'Please enter valid service information.';
        serviceMessage.style.color = 'red';
        return;
    }

    serviceMessage.textContent = 'Publishing service...';
    serviceMessage.style.color = '#64748b';

    try {
        const response = await fetch(`${API_URL}/services`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(serviceData)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not publish service.');
        }

        serviceMessage.textContent =
            'Service submitted successfully! Waiting for admin approval.';
        serviceMessage.style.color = 'green';

        serviceForm.reset();
        await loadMyServices();

    } catch (error) {
        serviceMessage.textContent = error.message;
        serviceMessage.style.color = 'red';
    }
});

// LOAD MY SERVICES
async function loadMyServices() {
    servicesContainer.innerHTML = '<p>Loading services...</p>';

    try {
        const response = await fetch(`${API_URL}/services/my-services`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not load your services.');
        }

        const services = data.services || [];

        if (services.length === 0) {
            servicesContainer.innerHTML =
                '<p>You have not published any services yet.</p>';
            return;
        }

        servicesContainer.innerHTML = services.map(service => `
            <article class="service-card">
                <h3>${escapeHTML(service.title)}</h3>
                <p>${escapeHTML(service.description)}</p>
                <p><strong>Price:</strong> ${escapeHTML(String(service.price))} RWF</p>
                <p><strong>Price type:</strong> ${escapeHTML(service.price_type)}</p>
                <p><strong>Location:</strong>
                    ${escapeHTML(service.district || '')}
                    ${escapeHTML(service.province || '')}
                </p>
                <p><strong>Status:</strong>
                    <span class="status ${escapeHTML(service.status)}">
                        ${escapeHTML(service.status)}
                    </span>
                </p>
            </article>
        `).join('');

    } catch (error) {
        servicesContainer.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;
    }
}

// Prevent HTML injection
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

loadMyServices();
