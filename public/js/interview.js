const SOCKET_BACKEND = "https://capsuconnect-api.onrender.com";
const SOCKET_TOKEN = localStorage.getItem("capsuToken") || localStorage.getItem("token") || localStorage.getItem("authToken") || "";
const socket = io(SOCKET_BACKEND, {
    auth: { token: SOCKET_TOKEN },
    transports: ["websocket", "polling"]
});


const localVideo =
    document.getElementById(
        "localVideo"
    );

const remoteVideo =
    document.getElementById(
        "remoteVideo"
    );


let localStream =
    null;

let peerConnection =
    null;

let roomId =
    null;


const configuration = {

    iceServers: []

};


/* =====================================================
   CAMERA
===================================================== */

async function startCamera() {

    localStream =
        await navigator
            .mediaDevices
            .getUserMedia({
                video: true,
                audio: true
            });


    localVideo.srcObject =
        localStream;
}


/* =====================================================
   PEER
===================================================== */

async function createPeer() {

    peerConnection =
        new RTCPeerConnection(
            configuration
        );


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


    peerConnection.ontrack =
        event => {

            remoteVideo.srcObject =
                event.streams[0];

        };


    peerConnection.onicecandidate =
        event => {

            if (
                event.candidate
            ) {

                socket.emit(
                    "ice-candidate",
                    event.candidate
                );

            }

        };

}


/* =====================================================
   JOIN ROOM
===================================================== */

async function joinRoom() {

    roomId =
        document.getElementById(
            "roomId"
        ).value.trim();


    if (!roomId) {

        alert(
            "Enter a room ID."
        );

        return;

    }


    if (!localStream) {

        await startCamera();

    }


    socket.emit(
        "join-video-room",
        roomId
    );

}


socket.on(
    "video-room-full",
    () => {

        alert(
            "This interview already has 2 participants."
        );

    }
);


/* =====================================================
   OFFER
===================================================== */

socket.on(
    "video-offer",
    async offer => {

        await createPeer();


        await peerConnection
            .setRemoteDescription(
                offer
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
            answer
        );

    }
);


/* =====================================================
   ANSWER
===================================================== */

socket.on(
    "video-answer",
    async answer => {

        if (!peerConnection) {
            return;
        }


        await peerConnection
            .setRemoteDescription(
                answer
            );

    }
);


/* =====================================================
   ICE
===================================================== */

socket.on(
    "ice-candidate",
    async candidate => {

        if (
            peerConnection &&
            candidate
        ) {

            try {

                await peerConnection
                    .addIceCandidate(
                        candidate
                    );

            } catch (error) {

                console.error(
                    error
                );

            }

        }

    }
);


/* =====================================================
   CLICK ROOM
===================================================== */

document
    .getElementById(
        "roomId"
    )
    .addEventListener(
        "change",
        async () => {

            if (!localStream) {

                await startCamera();

            }

        }
    );


/* =====================================================
   MICROPHONE
===================================================== */

document
    .getElementById(
        "micButton"
    )
    .onclick =
    () => {

        if (!localStream)
            return;


        const track =
            localStream
                .getAudioTracks()[0];


        if (track) {

            track.enabled =
                !track.enabled;

        }

    };


/* =====================================================
   CAMERA
===================================================== */

document
    .getElementById(
        "cameraButton"
    )
    .onclick =
    () => {

        if (!localStream)
            return;


        const track =
            localStream
                .getVideoTracks()[0];


        if (track) {

            track.enabled =
                !track.enabled;

        }

    };


/* =====================================================
   END
===================================================== */

document
    .getElementById(
        "endButton"
    )
    .onclick =
    () => {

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

        }


        if (roomId) {

            socket.emit(
                "leave-video-room"
            );

        }


        localVideo.srcObject =
            null;

        remoteVideo.srcObject =
            null;

    };