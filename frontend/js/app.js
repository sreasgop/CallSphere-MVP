// --- STATE MANAGEMENT ---
let callInterval = null;
let callSeconds = 0;
const state = {
    user: null,
    contacts: []
};

document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    
    // Auth Toggles
    document.getElementById('btn-show-register').onclick = () => toggleAuth('register');
    document.getElementById('btn-show-login').onclick = () => toggleAuth('login');
    
    // Login Submit
    document.getElementById('form-login').onsubmit = async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const pass = document.getElementById('login-pass').value;
        
        const res = await api.login(email, pass);
        if(res.success) {
            loadDashboard(res.user);
        } else {
            Swal.fire('Error', res.error || 'Login failed', 'error');
        }
    };

    // Register Submit
    document.getElementById('form-register').onsubmit = async (e) => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const pass = document.getElementById('reg-pass').value;

        const res = await api.register(name, email, pass);
        if(res.uid) {
            Swal.fire('Success', `Account Created! Your UID is ${res.uid}. Please Login.`, 'success');
            toggleAuth('login');
        } else {
            Swal.fire('Error', res.error, 'error');
        }
    };

    // Add Friend
    document.getElementById('btn-save-friend').onclick = async () => {
        const uid = document.getElementById('input-friend-uid').value;
        const res = await api.addContact(uid);
        if(res.success) {
            // Close modal
            const modalEl = document.getElementById('addFriendModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            modal.hide();
            Swal.fire('Added', `Added ${res.contact.name} to contacts.`, 'success');
            refreshContacts();
        } else {
            Swal.fire('Error', res.error, 'error');
        }
    };

    // Logout
    document.getElementById('btn-logout').onclick = () => {
        localStorage.removeItem('voip_user');
        location.reload();
    };
});

// --- HELPER FUNCTIONS ---

function toggleAuth(view) {
    if(view === 'register') {
        document.getElementById('form-login').style.display = 'none';
        document.getElementById('form-register').style.display = 'block';
    } else {
        document.getElementById('form-register').style.display = 'none';
        document.getElementById('form-login').style.display = 'block';
    }
}

function checkSession() {
    const saved = localStorage.getItem('voip_user');
    if(saved) {
        loadDashboard(JSON.parse(saved));
    }
}

async function loadDashboard(user) {
    state.user = user;
    
    // Switch Views
    document.getElementById('view-auth').classList.remove('active');
    document.getElementById('view-dashboard').classList.add('active');

    // Populate Sidebar
    document.getElementById('display-name').innerText = user.full_name;
    document.getElementById('display-uid').innerText = `UID: ${user.sip_uid}`;
    document.getElementById('user-avatar').innerText = user.full_name.substring(0,2).toUpperCase();

    // Load Friends
    if(window.VoIP) {
        VoIP.init(user);
    }
    refreshContacts();

}

// async function loadDashboard(user) {
//     state.user = user;
    
//     // ... (Existing UI Code) ...
//     document.getElementById('view-auth').classList.remove('active');
//     document.getElementById('view-dashboard').classList.add('active');
    
//     // ... (Existing Sidebar Code) ...

//     // === ADD THIS LINE ===
//     // Initialize VoIP with the logged-in user data
//     if(window.VoIP) {
//         VoIP.init(user);
//     }
// }

async function refreshContacts() {
    const list = document.getElementById('contact-list-ul');
    list.innerHTML = '<li class="text-center text-muted small mt-3">Loading...</li>';
    
    const contacts = await api.getContacts();
    list.innerHTML = '';

    if(contacts.length === 0) {
        list.innerHTML = '<li class="text-center text-muted small mt-3">No contacts yet.</li>';
        return;
    }

    contacts.forEach(c => {
        const li = document.createElement('li');
        li.className = 'contact-item';
        li.innerHTML = `
            <div class="d-flex align-items-center gap-2">
                <div class="rounded-circle bg-secondary d-flex align-items-center justify-content-center" style="width:32px;height:32px;font-size:0.8rem">
                    ${c.contact_name.substring(0,1)}
                </div>
                <div>
                    <div class="text-white small fw-bold">${c.contact_name}</div>
                    <div class="text-muted" style="font-size:0.7rem">${c.contact_uid}</div>
                </div>
            </div>
            <button class="btn btn-sm btn-dark rounded-circle" onclick="startCall('${c.contact_uid}', '${c.contact_name}')"><i class="bi bi-telephone-fill text-primary"></i></button>
        `;
        list.appendChild(li);
    });
}

// --- DIALER LOGIC ---
function toggleDialer() {
    document.getElementById('state-idle').style.display = 'none';
    document.getElementById('state-dialer').style.display = 'block';
}

function dialKey(key) {
    const input = document.getElementById('dial-input');
    input.value += key;
}

function clearDial() {
    document.getElementById('dial-input').value = '';
}

function initiateManualCall() {
    const uid = document.getElementById('dial-input').value;
    if(uid.length < 3) return;
    startCall(uid, "Unknown");
}

function startCallTimer() {
    // Reset
    callSeconds = 0;
    clearInterval(callInterval);
    
    const timerEl = document.getElementById('call-timer');
    timerEl.innerText = "00:00";
    timerEl.classList.remove('text-primary');
    timerEl.classList.add('text-white'); // Make it pop

    callInterval = setInterval(() => {
        callSeconds++;
        const mins = Math.floor(callSeconds / 60).toString().padStart(2, '0');
        const secs = (callSeconds % 60).toString().padStart(2, '0');
        timerEl.innerText = `${mins}:${secs}`;
    }, 1000);
}

// window.startCall = function(uid, name) {
//     // Hide dialer/idle, show call UI
//     document.getElementById('state-idle').style.display = 'none';
//     document.getElementById('state-dialer').style.display = 'none';
//     document.getElementById('state-incall').style.display = 'block';
    
//     document.getElementById('call-partner').innerText = name || uid;
    
//     // In next steps, we connect this to WebRTC
//     console.log(`Calling ${uid}...`);
// };

// window.endCall = function() {
//     document.getElementById('state-incall').style.display = 'none';
//     document.getElementById('state-idle').style.display = 'block';
// };


window.startCall = function(uid, name) {
    // UI Update
    document.getElementById('state-idle').style.display = 'none';
    document.getElementById('state-dialer').style.display = 'none';
    document.getElementById('state-incall').style.display = 'block';
    document.getElementById('call-partner').innerText = name || uid;

    // Trigger VoIP Engine
    VoIP.call(uid);
};

// window.endCall = function() {
//     // Trigger VoIP Hangup
//     if(VoIP) VoIP.terminate();

//     // UI Reset
//     document.getElementById('state-incall').style.display = 'none';
//     document.getElementById('state-idle').style.display = 'block';
// };

window.endCall = function() {
    if(window.VoIP) window.VoIP.terminate();
    
    // Stop Timer
    clearInterval(callInterval);
    document.getElementById('call-timer').innerText = "00:00";

    // UI Reset
    document.getElementById('state-incall').style.display = 'none';
    document.getElementById('state-idle').style.display = 'block';
};

// --- GLOBAL UI HELPERS (Used by webrtc.js) ---

// 1. Shows the Call UI (Video Screen)
window.showCallScreen = function(name) {
    document.getElementById('state-idle').style.display = 'none';
    document.getElementById('state-dialer').style.display = 'none';
    document.getElementById('state-incall').style.display = 'block';
    
    document.getElementById('call-partner').innerText = name || "Connected";
    
    // Reset Timer
    document.getElementById('call-timer').innerText = "Connecting...";
};

// 2. Starts the 00:00 Timer
// let callInterval = null;
window.startCallTimer = function() {
    clearInterval(callInterval);
    let seconds = 0;
    const timerEl = document.getElementById('call-timer');
    
    timerEl.innerText = "00:00";
    
    callInterval = setInterval(() => {
        seconds++;
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        timerEl.innerText = `${m}:${s}`;
    }, 1000);
};

// 3. Modifying the existing startCall to use the new helper
window.startCall = function(uid, name) {
    // Show UI immediately for the caller
    window.showCallScreen(name || uid);
    
    // Trigger the engine
    if(window.VoIP) {
        window.VoIP.call(uid);
    }
};

// 4. Modifying existing endCall to clean up
window.endCall = function() {
    if(window.VoIP) window.VoIP.terminate();
    
    clearInterval(callInterval);
    
    // Reset UI
    document.getElementById('state-incall').style.display = 'none';
    document.getElementById('state-idle').style.display = 'block';
    
    // Stop local video if active
    const localVid = document.getElementById('local-video');
    if(localVid.srcObject) {
        localVid.srcObject.getTracks().forEach(t => t.stop());
        localVid.srcObject = null;
    }
};