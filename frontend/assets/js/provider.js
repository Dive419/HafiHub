const API_URL = 'https://hafihub-service.onrender.com/api';

const params = new URLSearchParams(window.location.search);
const providerId = params.get('id');

const providerLoading = document.getElementById('providerLoading');
const providerContent = document.getElementById('providerContent');
const providerError = document.getElementById('providerError');

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

async function loadProviderProfile() {
    if (!providerId || !/^\d+$/.test(providerId)) {
        providerLoading.hidden = true;
        providerError.textContent = 'Invalid provider ID.';
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/services/provider/${providerId}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Unable to load provider.');
        }

        const provider = data.provider;

        document.getElementById('businessName').textContent =
            provider.business_name || 'Business';

        document.getElementById('providerName').textContent =
            `Provider: ${provider.full_name || 'Not available'}`;

        document.getElementById('businessDescription').textContent =
            provider.description || 'No business description available.';

        document.getElementById('province').textContent =
            provider.province || 'Not provided';

        document.getElementById('district').textContent =
            provider.district || 'Not provided';

        document.getElementById('sector').textContent =
            provider.sector || 'Not provided';

        document.getElementById('address').textContent =
            provider.address || 'Not provided';

        const phoneLink = document.getElementById('providerPhone');

        if (provider.phone) {
            phoneLink.textContent = provider.phone;
            phoneLink.href = `tel:${provider.phone}`;
        } else {
            phoneLink.textContent = 'Not available';
            phoneLink.removeAttribute('href');
        }

        document.getElementById('verifiedBadge').textContent =
            Number(provider.is_verified) === 1
                ? 'Verified Provider'
                : 'Not Verified';

        // SERVICES
        const servicesContainer =
            document.getElementById('providerServices');

        if (!data.services || data.services.length === 0) {
            servicesContainer.textContent =
                'This provider has no approved services yet.';
        } else {
            servicesContainer.innerHTML = data.services.map(service => `
                <article class="service-card">
                    <h3>${escapeHTML(service.title)}</h3>
                    <p>${escapeHTML(service.description)}</p>
                    <p>
                        Category:
                        ${escapeHTML(service.category_name || 'Other')}
                    </p>
                    <p>
                        Price:
                        ${escapeHTML(service.price)}
                    </p>
                    <p>
                        Price type:
                        ${escapeHTML(service.price_type)}
                    </p>
                    <a
                        href="book-service.html?service_id=${encodeURIComponent(service.id)}"
                        class="primary-btn"
                    >
                        Book Service
                    </a>
                </article>
            `).join('');
        }

        // REVIEWS
        const reviewsContainer =
            document.getElementById('providerReviews');

        if (!data.reviews || data.reviews.length === 0) {
            reviewsContainer.textContent = 'No reviews yet.';
        } else {
            reviewsContainer.innerHTML = data.reviews.map(review => `
                <article class="booking-card">
                    <h3>${escapeHTML(review.customer_name)}</h3>
                    <p>Rating: ${escapeHTML(review.rating)} / 5</p>
                    <p>${escapeHTML(review.comment || 'No comment')}</p>
                    <small>${escapeHTML(review.created_at)}</small>
                </article>
            `).join('');
        }

        providerLoading.hidden = true;
        providerContent.hidden = false;

    } catch (error) {
        providerLoading.hidden = true;
        providerError.textContent = error.message;
    }
}

loadProviderProfile();

// LOGOUT
const logoutBtn = document.getElementById('logoutBtn');

if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('hafihub_token');
        sessionStorage.removeItem('hafihub_user');
        window.location.href = 'login.html';
    });
}