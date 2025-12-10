/* 
   SIP / WEBRTC MANAGER
   Handles the actual voice/video traffic via Asterisk
*/

// class CallManager {
//     constructor() {
//         this.ua = null;
//         this.session = null;
//     }

//     init(userUid, password) {
//         console.log(`Initializing SIP Stack for ${userUid}`);

//         // TODO: This URL needs to be your specific Asterisk IP later
//         // const socket = new JsSIP.WebSocketInterface('wss://YOUR_IP:8089/ws');

//         /*
//         const config = {
//             sockets: [socket],
//             uri: `sip:${userUid}@YOUR_IP`,
//             password: password
//         };

//         this.ua = new JsSIP.UA(config);
//         this.ua.start();
//         */
//     }

//     makeCall(targetUid) {
//         // this.ua.call(...)
//     }
// }

// const VoIP = new CallManager();


/* 
   =============================================
   NEXUS VOICE - WEBRTC ENGINE (JsSIP)
   =============================================
   Handles SIP Registration, Calling, and Media Streams
*/

// // !!! REPLACE THIS WITH YOUR WSL IP ADDRESS !!!
// // Run 'hostname -I' in Ubuntu to find this.
// const ASTERISK_IP = "172.25.213.69"; // e.g. "172.25.160.205"
// const ASTERISK_PORT = "8089";
// const WSS_URL = `wss://${ASTERISK_IP}:${ASTERISK_PORT}/ws`;

// class VoIPEngine {
//     constructor() {
//         this.ua = null;      // User Agent (The 'Phone')
//         this.session = null; // Current Call Session
//     }

//     // 1. Initialize & Register the User
//     init(user) {
//         if (!user || !user.sip_uid) {
//             console.error("Invalid user data for VoIP init");
//             return;
//         }

//         console.log(`[VoIP] Initializing for UID: ${user.sip_uid}`);

//         const socket = new JsSIP.WebSocketInterface(WSS_URL);

//         const config = {
//             sockets: [socket],
//             uri: `sip:${user.sip_uid}@${ASTERISK_IP}`,
//             password: user.password_hash, // Plaintext password from DB
//             display_name: user.full_name,
//             register: true
//         };

//         this.ua = new JsSIP.UA(config);

//         // --- Event Listeners ---

//         // Connected to Asterisk WSS
//         this.ua.on('connected', () => {
//             console.log("[VoIP] WebSocket Connected");
//             this.updateStatus('connected');
//         });

//         // Disconnected
//         this.ua.on('disconnected', () => {
//             console.log("[VoIP] Disconnected");
//             this.updateStatus('disconnected');
//         });

//         // Registered Successfully
//         this.ua.on('registered', () => {
//             console.log("[VoIP] SIP Registered");
//             this.updateStatus('registered');
//         });

//         // Registration Failed
//         this.ua.on('registrationFailed', (e) => {
//             console.error("[VoIP] Registration Failed:", e.cause);
//             this.updateStatus('failed');
//         });

//         // INCOMING CALL HANDLER
//         this.ua.on('newRTCSession', (data) => {
//             const session = data.session;

//             // Is someone calling us?
//             if (session.direction === 'incoming') {
//                 console.log("[VoIP] Incoming Call from " + session.remote_identity.uri.user);

//                 Swal.fire({
//                     title: 'Incoming Call',
//                     text: `User ${session.remote_identity.uri.user} is calling...`,
//                     icon: 'info',
//                     showCancelButton: true,
//                     confirmButtonText: 'Answer',
//                     cancelButtonText: 'Decline',
//                     confirmButtonColor: '#2ecc71',
//                     cancelButtonColor: '#e74c3c'
//                 }).then((result) => {
//                     if (result.isConfirmed) {
//                         session.answer({
//                             mediaConstraints: { audio: true, video: true }
//                         });
//                     } else {
//                         session.terminate();
//                     }
//                 });
//             }

//             // Hook up Session Events (for both Incoming & Outgoing)
//             this.handleSessionEvents(session);
//         });

//         this.ua.start();
//     }

//     // 2. Make a Call
//     call(targetUid) {
//         if (!this.ua) return;

//         console.log(`[VoIP] Calling ${targetUid}...`);

//         const options = {
//             mediaConstraints: { audio: true, video: true },
//             pcConfig: {
//                 iceServers: [{ urls: ['stun:stun.l.google.com:19302'] }]
//             }
//         };

//         this.session = this.ua.call(`sip:${targetUid}@${ASTERISK_IP}`, options);
//         this.handleSessionEvents(this.session);
//     }

//     // 3. Handle Media & Session State
//     handleSessionEvents(session) {
//         this.session = session;

//         // Call Confirmed (Connected)
//         session.on('confirmed', () => {
//             console.log("[VoIP] Call Connected");
//             // Start the UI Timer
//             if (window.startCallTimer) window.startCallTimer();
//         });

//         // Call Ended
//         session.on('ended', () => {
//             console.log("[VoIP] Call Ended");
//             window.endCall(); // Trigger UI cleanup
//             this.session = null;
//         });

//         session.on('failed', (e) => {
//             console.log("[VoIP] Call Failed:", e.cause);
//             Swal.fire('Call Failed', e.cause, 'error');
//             window.endCall();
//             this.session = null;
//         });

//         // --- STREAM HANDLING ---

//         // When the connection is ready, grab streams
//         session.connection.addEventListener('addstream', (e) => {
//             console.log("[VoIP] Remote Stream Added");
//             const remoteVideo = document.getElementById('remote-video');
//             remoteVideo.srcObject = e.stream;
//             remoteVideo.play();
//         });

//         // **FIX: Show Local Video (Selfie View)**
//         // We wait slightly for the peer connection to establish local streams
//         setTimeout(() => {
//             const localStream = session.connection.getLocalStreams()[0];
//             if (localStream) {
//                 console.log("[VoIP] Local Stream Added");
//                 const localVideo = document.getElementById('local-video');
//                 localVideo.srcObject = localStream;
//                 localVideo.muted = true; // Mute self to avoid echo
//                 localVideo.play();
//             }
//         }, 1000);
//     }

//     // 4. End Call
//     terminate() {
//         if (this.session) {
//             this.session.terminate();
//         }
//     }

//     // Helper: Update UI Status Icons
//     updateStatus(status) {
//         const el = document.querySelector('.connection-status');
//         if (!el) return;

//         if (status === 'registered') {
//             el.innerHTML = '<i class="bi bi-check-circle-fill"></i> Online';
//             el.className = 'connection-status text-success small';
//         } else if (status === 'disconnected' || status === 'failed') {
//             el.innerHTML = '<i class="bi bi-wifi-off"></i> Offline';
//             el.className = 'connection-status text-danger small';
//         } else if (status === 'connected') {
//             el.innerHTML = '<i class="bi bi-wifi"></i> Connected';
//             el.className = 'connection-status text-warning small';
//         }
//     }
// }

// // Export instance
// const VoIP = new VoIPEngine();

/* 
   =============================================
   NEXUS VOICE - WEBRTC ENGINE (FINAL UI FIX)
   =============================================
*/

// !!! USE YOUR WINDOWS LAN IP !!!
const ASTERISK_IP = "172.25.213.69"; // Change this to your PC's IP
const ASTERISK_PORT = "8089";
const WSS_URL = `wss://${ASTERISK_IP}:${ASTERISK_PORT}/ws`;

// Simple beep sound for ringtone
const ringtone = new Audio('https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg');
ringtone.loop = true;

class VoIPEngine {
    constructor() {
        this.ua = null;
        this.session = null;
    }

    init(user) {
        if (!user || !user.sip_uid) return;

        const socket = new JsSIP.WebSocketInterface(WSS_URL);
        const config = {
            sockets: [socket],
            uri: `sip:${user.sip_uid}@${ASTERISK_IP}`,
            password: user.password_hash,
            display_name: user.full_name,
            register: true
        };

        this.ua = new JsSIP.UA(config);

        // Debugging Status
        this.ua.on('connected', () => this.updateStatus('connected'));
        this.ua.on('disconnected', () => this.updateStatus('disconnected'));
        this.ua.on('registered', () => this.updateStatus('registered'));
        this.ua.on('registrationFailed', (e) => this.updateStatus('failed'));

        // === INCOMING CALL HANDLER ===
        this.ua.on('newRTCSession', (data) => {
            const session = data.session;

            if (session.direction === 'incoming') {
                console.log("[VoIP] Incoming Call...");
                
                // 1. Play Sound
                ringtone.play().catch(e => console.log("Audio permission needed"));

                // 2. Show Alert
                Swal.fire({
                    title: 'Incoming Call',
                    text: `${session.remote_identity.uri.user} is calling...`,
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'Answer Video',
                    cancelButtonText: 'Decline',
                    confirmButtonColor: '#2ecc71',
                    cancelButtonColor: '#d63031',
                    allowOutsideClick: false
                }).then((result) => {
                    // Stop Sound
                    ringtone.pause();
                    ringtone.currentTime = 0;

                    if (result.isConfirmed) {
                        // 3. ANSWER THE CALL
                        session.answer({
                            mediaConstraints: { audio: true, video: true }
                        });
                        
                        // 4. *** CRITICAL: OPEN THE UI ***
                        // This was missing before!
                        if(window.showCallScreen) {
                            window.showCallScreen(session.remote_identity.uri.user);
                        }
                    } else {
                        session.terminate();
                    }
                });
            }

            this.handleSessionEvents(session);
        });

        this.ua.start();
    }

    call(targetUid) {
        if (!this.ua) return;
        
        const options = {
            mediaConstraints: { audio: true, video: true },
            pcConfig: { iceServers: [{ urls: ['stun:stun.l.google.com:19302'] }] }
        };

        this.session = this.ua.call(`sip:${targetUid}@${ASTERISK_IP}`, options);
        this.handleSessionEvents(this.session);
    }

    handleSessionEvents(session) {
        this.session = session;

        // When Call Connects
        session.on('confirmed', () => {
            console.log("[VoIP] Call Connected");
            if (window.startCallTimer) window.startCallTimer();
        });

        // When Call Ends
        session.on('ended', () => {
            console.log("[VoIP] Call Ended");
            ringtone.pause();
            ringtone.currentTime = 0;
            if(window.endCall) window.endCall(); 
            this.session = null;
        });

        session.on('failed', (e) => {
            console.log("[VoIP] Call Failed");
            ringtone.pause();
            ringtone.currentTime = 0;
            if(window.endCall) window.endCall();
            this.session = null;
        });

        // Video Stream Handling
        session.connection.addEventListener('addstream', (e) => {
            console.log("[VoIP] Remote Stream Received");
            const remoteVideo = document.getElementById('remote-video');
            remoteVideo.srcObject = e.stream;
            remoteVideo.play();
        });
        
        // Local Stream (Selfie)
        setTimeout(() => {
            if(session.connection.getLocalStreams().length > 0) {
                const localVideo = document.getElementById('local-video');
                localVideo.srcObject = session.connection.getLocalStreams()[0];
                localVideo.muted = true;
                localVideo.play();
            }
        }, 1000);
    }

    terminate() {
        if (this.session) this.session.terminate();
    }

    updateStatus(status) {
        const el = document.querySelector('.connection-status');
        if (!el) return;
        if (status === 'registered') {
            el.innerHTML = '<i class="bi bi-check-circle-fill"></i> Online';
            el.className = 'connection-status text-success small';
        } else {
            el.innerHTML = '<i class="bi bi-wifi-off"></i> Offline';
            el.className = 'connection-status text-danger small';
        }
    }
}

const VoIP = new VoIPEngine();