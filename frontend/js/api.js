const API_BASE = "http://192.168.0.105:5000";

const api = {
    // 1. REGISTER
    async register(fullName, email, password) {
        try {
            const response = await fetch(`${API_BASE}/api/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ full_name: fullName, email, password })
            });
            return await response.json();
        } catch (e) {
            return { error: "Server connection failed" };
        }
    },

    // 2. LOGIN
    async login(email, password) {
        try {
            const response = await fetch(`${API_BASE}/api/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await response.json();
            
            if (response.ok) {
                // Save user session locally
                localStorage.setItem('voip_user', JSON.stringify(data.user));
            }
            return data;
        } catch (e) {
            return { error: "Server connection failed" };
        }
    },

    // 3. ADD CONTACT
    async addContact(targetUid) {
        const user = JSON.parse(localStorage.getItem('voip_user'));
        if (!user) return { error: "Not logged in" };

        try {
            const response = await fetch(`${API_BASE}/api/contacts/add`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: user.id, target_uid: targetUid })
            });
            return await response.json();
        } catch (e) {
            return { error: "Network Error" };
        }
    },

    // 4. GET CONTACTS
    async getContacts() {
        const user = JSON.parse(localStorage.getItem('voip_user'));
        if (!user) return [];

        try {
            const response = await fetch(`${API_BASE}/api/contacts/${user.id}`);
            return await response.json();
        } catch (e) {
            return [];
        }
    }
};