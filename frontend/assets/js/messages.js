
const API_URL = 'https://hafihub-service.onrender.com/api';

const token = sessionStorage.getItem('hafihub_token');

let currentUser = null;
let contacts = [];
let selectedUserId = null;

try {
    currentUser = JSON.parse(
        sessionStorage.getItem('hafihub_user') || 'null'
    );
} catch {
    currentUser = null;
}

const contactsList = document.getElementById('contactsList');
const contactSearch = document.getElementById('contactSearch');
const chatMessages = document.getElementById('chatMessages');
const emptyChat = document.getElementById('emptyChat');
const activeChat = document.getElementById('activeChat');
const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');
const messageStatus = document.getElementById('messageStatus');

// AUTHENTICATION

if (!token || !currentUser) {
    window.location.href = 'login.html';
}

// API REQUEST

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Something went wrong.');
    }

    return data;
}

// LOAD CONTACTS

async function loadContacts() {
    try {
        const data = await apiRequest('/contacts');

        contacts = data.users || [];

        document.getElementById('totalContacts').textContent =
            `${contacts.length} contacts`;

        renderContacts(contacts);

        loadUnreadCount();

    } catch (error) {
        contactsList.textContent = error.message;
    }
}

// DISPLAY CONTACTS


function renderContacts(users) {
    contactsList.innerHTML = '';

    if (!users.length) {
        contactsList.textContent = 'No contacts found.';
        return;
    }

    users.forEach(user => {
        const item = document.createElement('div');

        item.className = 'contact-item';

        if (Number(user.id) === Number(selectedUserId)) {
            item.classList.add('selected');
        }

        const avatar = document.createElement('div');
        avatar.className = 'user-avatar';
        avatar.textContent = user.full_name.charAt(0).toUpperCase();

        const details = document.createElement('div');
        details.className = 'contact-details';

        const name = document.createElement('h4');
        name.textContent = user.full_name;

        const preview = document.createElement('p');
        preview.textContent = user.last_message || user.email;

        const role = document.createElement('span');
        role.className = 'contact-role';
        role.textContent = user.role;

        // ONLINE / OFFLINE STATUS
        const status = document.createElement('div');

        if (isUserOnline(user.last_seen)) {
            status.className = 'online-status';

            const dot = document.createElement('span');
            dot.className = 'online-dot';

            const label = document.createElement('span');
            label.textContent = 'Online';

            status.append(dot, label);
        } else {
            status.className = 'offline-status';
            status.textContent = 'Offline';
        }

        details.append(name, preview, role, status);

        item.append(avatar, details);

        if (Number(user.unread_count) > 0) {
            const badge = document.createElement('span');
            badge.className = 'unread-badge';
            badge.textContent = user.unread_count;
            item.appendChild(badge);
        }

        item.addEventListener('click', () => {
            openConversation(user);
        });

        contactsList.appendChild(item);
    });
}

// CHECK ONLINE STATUS
function isUserOnline(lastSeen) {
    if (!lastSeen) return false;

    const lastSeenTime = new Date(lastSeen).getTime();

    if (Number.isNaN(lastSeenTime)) return false;

    return (Date.now() - lastSeenTime) <= 60000;
}

// OPEN CONVERSATION

async function openConversation(user) {
    selectedUserId = Number(user.id);

    emptyChat.classList.add('hidden');
    activeChat.classList.remove('hidden');

    document.getElementById('chatUserName').textContent =
        user.full_name;

    document.getElementById('chatUserRole').textContent =
        user.role;

    document.getElementById('chatAvatar').textContent =
        user.full_name.charAt(0).toUpperCase();

    renderContacts(
        contacts.filter(item =>
            item.full_name.toLowerCase().includes(
                contactSearch.value.toLowerCase()
            )
        )
    );

    await loadConversation();

    messageInput.focus();
}

// LOAD MESSAGES

async function loadConversation() {
    if (!selectedUserId) return;

    try {
        const data = await apiRequest(`/${selectedUserId}`);

        chatMessages.innerHTML = '';

        data.messages.forEach(message => {
            const bubble = document.createElement('div');

            bubble.className = 'message-bubble';

            const isSent =
                Number(message.sender_id) === Number(currentUser.id);

            bubble.classList.add(
                isSent ? 'sent' : 'received'
            );

            const content = document.createElement('div');
            content.textContent = message.message;

            const time = document.createElement('span');
            time.className = 'message-time';

            time.textContent = new Date(
                message.created_at
            ).toLocaleString();

            bubble.append(content, time);

            chatMessages.appendChild(bubble);
        });

        chatMessages.scrollTop = chatMessages.scrollHeight;

        await apiRequest(`/${selectedUserId}/read`, {
            method: 'PUT'
        });

        loadContacts();
        loadUnreadCount();

    } catch (error) {
        chatMessages.textContent = error.message;
    }
}

// SEND MESSAGE

messageForm.addEventListener('submit', async event => {
    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message || !selectedUserId) return;

    const sendButton = document.getElementById('sendMessageBtn');

    sendButton.disabled = true;
    messageStatus.textContent = 'Sending...';

    try {
        await apiRequest('/send', {
            method: 'POST',
            body: JSON.stringify({
                receiver_id: selectedUserId,
                message
            })
        });

        messageInput.value = '';

        messageStatus.textContent = '';

        await loadConversation();

    } catch (error) {
        messageStatus.textContent = error.message;
    } finally {
        sendButton.disabled = false;
    }
});

// SEARCH CONTACTS

contactSearch.addEventListener('input', () => {
    const search = contactSearch.value.toLowerCase();

    const filtered = contacts.filter(user =>
        user.full_name.toLowerCase().includes(search) ||
        user.role.toLowerCase().includes(search)
    );

    renderContacts(filtered);
});

// UNREAD COUNT

async function loadUnreadCount() {
    try {
        const data = await apiRequest('/unread-count');

        document.getElementById('navUnreadCount').textContent =
            data.unread_count > 0
                ? `(${data.unread_count})`
                : '';

    } catch (error) {
        console.error(error);
    }
}

// LOGOUT

document.getElementById('logoutBtn').addEventListener('click', event => {
    event.preventDefault();

    sessionStorage.removeItem('hafihub_token');
    sessionStorage.removeItem('hafihub_user');

    window.location.href = 'login.html';
});

// REFRESH MESSAGES

loadContacts();

setInterval(() => {
    loadContacts();
    loadUnreadCount();

    if (selectedUserId) {
        loadConversation();
    }
}, 10000);
