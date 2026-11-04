const SOCKET_BACKEND = "https://capsuconnect-api.onrender.com";
const SOCKET_TOKEN = localStorage.getItem("capsuToken") || localStorage.getItem("token") || localStorage.getItem("authToken") || "";
const socket = io(SOCKET_BACKEND, {
    auth: { token: SOCKET_TOKEN },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
    withCredentials: true
});
socket.on("connect", () => {
    console.log("[CAPSU SOCKET] Connected:", socket.id);

    statusElement.textContent = "Connected to meeting server";
});

socket.on("connect_error", (error) => {
    console.error("[CAPSU SOCKET] Connection error:", error.message);

    statusElement.textContent =
        "Connection error: " + error.message;
});

socket.on("disconnect", (reason) => {
    console.warn("[CAPSU SOCKET] Disconnected:", reason);

    statusElement.textContent =
        "Disconnected. Reconnecting...";
});

socket.io.on("reconnect_attempt", (attempt) => {
    console.log("[CAPSU SOCKET] Reconnection attempt:", attempt);
});


const localVideo =
    document.getElementById(
        "localVideo"
    );


const remoteVideo =
    document.getElementById(
        "remoteVideo"
    );


const remotePlaceholder =
    document.getElementById(
        "remotePlaceholder"
    );


const roomInput =
    document.getElementById(
        "roomInput"
    );


const joinButton =
    document.getElementById(
        "joinRoomButton"
    );


const joinPanel =
    document.getElementById(
        "joinPanel"
    );


const roomDisplay =
    document.getElementById(
        "roomIdDisplay"
    );


const statusElement =
    document.getElementById(
        "videoStatus"
    );


let localStream = null;

let peerConnection = null;

let currentRoom = null;

let isCaller = false;


const configuration = {
    iceServers: [
        {
            urls: "stun:stun.l.google.com:19302"
        },
        {
            urls: "stun:stun1.l.google.com:19302"
        }
    ]
};


async function startCamera() {

    try {

        localStream =
            await navigator
                .mediaDevices
                .getUserMedia({

                    video: true,

                    audio: true

                });


        localVideo.srcObject =
            localStream;


        statusElement.textContent =
            "Camera and microphone ready";


    } catch (error) {

        console.error(error);

        statusElement.textContent =
            "Camera/microphone permission denied.";

    }

}


async function createPeer() {

    peerConnection =
        new RTCPeerConnection(
            configuration
        );


    if (localStream) {

        localStream
            .getTracks()
            .forEach(
                track => {

                    peerConnection.addTrack(
                        track,
                        localStream
                    );

                }
            );

    }


    peerConnection.ontrack =
        event => {

            remoteVideo.srcObject =
                event.streams[0];


            remotePlaceholder.style.display =
                "none";

        };


    peerConnection.onicecandidate =
        event => {

            if (
                event.candidate &&
                currentRoom
            ) {

                socket.emit(
                    "ice-candidate",
                    {

                        roomId:
                            currentRoom,

                        candidate:
                            event.candidate

                    }
                );

            }

        };

}


async function callUser() {

    await createPeer();


    const offer =
        await peerConnection
            .createOffer();


    await peerConnection
        .setLocalDescription(
            offer
        );


    socket.emit(
        "video-offer",
        {

            roomId:
                currentRoom,

            offer

        }
    );

}


socket.on(
    "video-offer",
    async data => {

        if (
            data.roomId !==
            currentRoom
        ) {

            return;

        }


        await createPeer();


        await peerConnection
            .setRemoteDescription(
                data.offer
            );


        const answer =
            await peerConnection
                .createAnswer();


        await peerConnection
            .setLocalDescription(
                answer
            );


        socket.emit(
            "video-answer",
            {

                roomId:
                    currentRoom,

                answer

            }
        );

    }
);


socket.on(
    "video-answer",
    async data => {

        if (
            data.roomId !==
            currentRoom
        ) {

            return;

        }


        if (!peerConnection) {
            return;
        }


        await peerConnection
            .setRemoteDescription(
                data.answer
            );

    }
);


socket.on(
    "ice-candidate",
    async data => {

        if (
            data.roomId !==
            currentRoom
        ) {

            return;

        }


        if (
            peerConnection &&
            data.candidate
        ) {

            try {

                await peerConnection
                    .addIceCandidate(
                        data.candidate
                    );

            } catch (error) {

                console.error(error);

            }

        }

    }
);


socket.on(
    "video-user-joined",
    async () => {

        statusElement.textContent =
            "Participant joined";


        await callUser();

    }
);


socket.on(
    "video-room-full",
    () => {

        alert(
            "This interview room already has 2 participants."
        );

    }
);


joinButton.addEventListener(
    "click",
    async () => {

        const room =
            roomInput.value.trim();


        if (!room) {

            alert(
                "Please enter a room code."
            );

            return;

        }


        if (!localStream) {

            await startCamera();

        }


        currentRoom =
            room;


        roomDisplay.textContent =
            room;


        socket.emit(
            "join-video-room",
            room
        );


        joinPanel.style.display =
            "none";


        statusElement.textContent =
            "Waiting for another participant...";

    }
);


document
    .getElementById(
        "micButton"
    )
    .onclick = () => {

        if (!localStream) {
            return;
        }


        const track =
            localStream
                .getAudioTracks()[0];


        if (!track) {
            return;
        }


        track.enabled =
            !track.enabled;

    };


document
    .getElementById(
        "cameraButton"
    )
    .onclick = () => {

        if (!localStream) {
            return;
        }


        const track =
            localStream
                .getVideoTracks()[0];


        if (!track) {
            return;
        }


        track.enabled =
            !track.enabled;

    };


document
    .getElementById(
        "endButton"
    )
    .onclick = () => {

        if (localStream) {

            localStream
                .getTracks()
                .forEach(
                    track =>
                        track.stop()
                );

        }


        if (peerConnection) {

            peerConnection.close();

            peerConnection =
                null;

        }


        if (currentRoom) {

            socket.emit(
                "leave-video-room",
                currentRoom
            );

        }


        window.location.href =
            "/dashboard.html";

    };


startCamera();