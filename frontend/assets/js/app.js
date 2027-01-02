
const API_URL = 'https://hafihub-service.onrender.com/api';

// Load approved services
async function loadServices() {
    const container = document.getElementById('servicesContainer');

    try {
        const response = await fetch(`${API_URL}/services`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Failed to load services.');
        }

        if (!data.services || data.services.length === 0) {
            container.innerHTML = '<p>No services available yet.</p>';
            return;
        }

        container.innerHTML = data.services.map(service => `
            <div class="service-card">
                <h3>${escapeHTML(service.title)}</h3>
                <p>${escapeHTML(service.description)}</p>
                <p><strong>Price:</strong> ${escapeHTML(String(service.price))}</p>
                <p><strong>Provider:</strong> ${escapeHTML(service.provider_name || 'Provider')}</p>
            </div>
        `).join('');

    } catch (error) {
        console.error(error);
        container.innerHTML = '<p>Could not load services. Please try again.</p>';
    }
}

function escapeHTML(value) {
    return value.replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

loadServices();
