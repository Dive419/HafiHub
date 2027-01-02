
const API_URL = 'https://hafihub-service.onrender.com/api';

const token = sessionStorage.getItem('hafihub_token');

let user = {};

try {
    user = JSON.parse(sessionStorage.getItem('hafihub_user')) || {};
} catch (error) {
    user = {};
}

// HTML ELEMENTS
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('search');
const categorySelect = document.getElementById('category_id');
const provinceInput = document.getElementById('province');
const districtInput = document.getElementById('district');
const servicesList = document.getElementById('servicesList');
const resultCount = document.getElementById('resultCount');
const clearBtn = document.getElementById('clearBtn');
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

// ESCAPE HTML
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

// LOAD CATEGORIES
async function loadCategories() {
    if (!categorySelect) return;

    try {
        const response = await fetch(`${API_URL}/categories`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Categories unavailable.');
        }

        categorySelect.innerHTML =
            '<option value="">All Categories</option>';

        (data.categories || []).forEach(category => {
            const option = document.createElement('option');

            option.value = category.id;
            option.textContent = category.name;

            categorySelect.appendChild(option);
        });

    } catch (error) {
        console.warn('Categories could not be loaded:', error.message);
        // Search Services irakomeza gukora nubwo categories zitabonetse.
    }
}

// SEARCH SERVICES
async function searchServices() {
    if (!servicesList || !resultCount) return;

    servicesList.innerHTML = '<p>Loading services...</p>';
    resultCount.textContent = '';

    const params = new URLSearchParams();

    if (searchInput?.value.trim()) {
        params.append('search', searchInput.value.trim());
    }

    if (categorySelect?.value) {
        params.append('category_id', categorySelect.value);
    }

    if (provinceInput?.value.trim()) {
        params.append('province', provinceInput.value.trim());
    }

    if (districtInput?.value.trim()) {
        params.append('district', districtInput.value.trim());
    }

    try {
        const response = await fetch(
            `${API_URL}/services?${params.toString()}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Unable to load services.');
        }

        displayServices(data.services || []);

    } catch (error) {
        console.error('Search error:', error);

        servicesList.innerHTML = `
            <div class="booking-card">
                <h3>Something went wrong</h3>
                <p>${escapeHTML(error.message)}</p>
                <p>Please check whether the HafiHub server is running.</p>
            </div>
        `;

        resultCount.textContent = 'Unable to load services.';
    }
}

// DISPLAY SERVICES
function displayServices(services) {
    resultCount.textContent = `${services.length} service(s) found`;

    if (services.length === 0) {
        servicesList.innerHTML = `
            <div class="booking-card">
                <h3>No services found</h3>
                <p>Try another service name or location.</p>
            </div>
        `;
        return;
    }

    servicesList.innerHTML = services.map(service => `
        <div class="service-card">

            <h3>${escapeHTML(service.title)}</h3>

            <p>${escapeHTML(service.description)}</p>

            <p>
                <strong>Category:</strong>
                ${escapeHTML(service.category_name || 'General')}
            </p>

            <p>
                <strong>Provider:</strong>
                ${escapeHTML(
                    service.business_name || service.provider_name || 'Provider'
                )}
            </p>

            <p>
                <strong>Location:</strong>
                ${escapeHTML(service.district)},
                ${escapeHTML(service.province)}
            </p>

            <p>
                <strong>Price:</strong>
                ${escapeHTML(service.price)}
                (${escapeHTML(service.price_type)})
            </p>

            ${
                Number(service.is_verified) === 1
                    ? '<p class="verified">Verified Provider</p>'
                    : ''
            }

            <a
                href="provider.html?id=${encodeURIComponent(service.provider_id)}"
                class="secondary-btn">
                View Provider
            </a>

            <a
                href="book-service.html?service_id=${encodeURIComponent(service.id)}"
                class="primary-btn">
                Book Now
            </a>

        </div>
    `).join('');
}

// SUBMIT SEARCH
if (searchForm) {
    searchForm.addEventListener('submit', event => {
        event.preventDefault();
        searchServices();
    });
}

// CLEAR FILTERS
if (clearBtn && searchForm) {
    clearBtn.addEventListener('click', () => {
        searchForm.reset();
        searchServices();
    });
}

// INITIALIZE
async function initializeSearch() {
    await loadCategories();

    // Load all approved services immediately.
    await searchServices();
}

if (token && user.role) {
    initializeSearch();
}
