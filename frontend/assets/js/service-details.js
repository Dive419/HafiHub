const API_URL = 'https://hafihub-service.onrender.com/api';

const serviceDetails = document.getElementById('serviceDetails');

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

async function loadServiceDetails() {
    const params = new URLSearchParams(window.location.search);
    const serviceId = params.get('id');

    if (!serviceId || !/^\d+$/.test(serviceId)) {
        serviceDetails.innerHTML = '<p>Invalid service ID.</p>';
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/services/${encodeURIComponent(serviceId)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success || !data.service) {
            throw new Error(data.message || 'Service not found.');
        }

        const service = data.service;

        serviceDetails.innerHTML = `
            <article class="service-card">
                <h2>${escapeHTML(service.title)}</h2>
                <p>${escapeHTML(service.description)}</p>

                <p><strong>Category:</strong>
                    ${escapeHTML(service.category_name)}</p>

                <p><strong>Provider:</strong>
                    ${escapeHTML(service.business_name)}</p>

                <p><strong>Location:</strong>
                    ${escapeHTML(service.district)},
                    ${escapeHTML(service.province)}</p>

                <p><strong>Price:</strong>
                    ${escapeHTML(service.price)}
                    (${escapeHTML(service.price_type)})</p>

                <a href="book-service.html?service_id=${encodeURIComponent(service.id)}">
                    Book This Service
                </a>
            </article>
        `;

    } catch (error) {
        console.error(error);
        serviceDetails.innerHTML =
            '<p>Could not load service details.</p>';
    }
}

loadServiceDetails();
