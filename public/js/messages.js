const CHAT_BACKEND = "https://capsuconnect-api.onrender.com";
function getChatToken() {
    return localStorage.getItem("capsuToken") || localStorage.getItem("token") || localStorage.getItem("authToken") || "";
}
const chatToken = getChatToken();
const socket = io(CHAT_BACKEND, { auth: { token: chatToken }, transports: ["websocket", "polling"] });

let currentConversationId = null;

let currentUserId = 0;


const messageList =
    document.getElementById(
        "messageList"
    );

const messageForm =
    document.getElementById(
        "messageForm"
    );

const messageInput =
    document.getElementById(
        "messageInput"
    );


function loadCurrentUser() {

    const stored =
        localStorage.getItem("capsuUser") || localStorage.getItem("capsu_user");


    if (!stored) {
        return;
    }


    try {

        const user =
            JSON.parse(stored);


        currentUserId =
            user.id;

    } catch (error) {

        console.error(error);

    }

}


function selectConversation(
    conversationId,
    name
) {

    currentConversationId =
        conversationId;


    document.getElementById(
        "chatUserName"
    ).textContent =
        name;


    document.getElementById(
        "chatUserStatus"
    ).textContent =
        "Online";


    messageList.innerHTML = "";


    socket.emit(
        "join-conversation",
        conversationId
    );


    loadMessages(
        conversationId
    );

}


async function loadMessages(
    conversationId
) {

    try {

        const response =
            await fetch(
                `${CHAT_BACKEND}/api/messages/${conversationId}`,
                { headers: chatToken ? { Authorization: `Bearer ${chatToken}` } : {} }
            );


        if (!response.ok) {
            return;
        }


        const data =
            await response.json();


        const messages =
            data.messages || [];


        messageList.innerHTML = "";


        messages.forEach(
            message => {

                addMessage(
                    message
                );

            }
        );


    } catch (error) {

        console.error(error);

    }

}


function addMessage(message) {

    const wrapper =
        document.createElement(
            "div"
        );


    const mine =
        Number(message.sender_id) ===
        Number(currentUserId);


    wrapper.className =
        `message ${
            mine
                ? "mine"
                : ""
        }`;


    wrapper.innerHTML = `

        <div class="message-bubble">

            <div>
                ${escapeHtml(
                    message.message
                )}
            </div>

            <div class="message-time">
                ${
                    message.created_at
                        ? new Date(
                            message.created_at
                        ).toLocaleTimeString()
                        : ""
                }
            </div>

        </div>

    `;


    messageList.appendChild(
        wrapper
    );


    messageList.scrollTop =
        messageList.scrollHeight;

}


messageForm.addEventListener(
    "submit",
    async event => {

        event.preventDefault();


        const message =
            messageInput.value.trim();


        if (
            !message ||
            !currentConversationId
        ) {

            return;

        }


        socket.emit(
            "send-message",
            {

                conversationId:
                    currentConversationId,

                senderId:
                    currentUserId,

                message

            }
        );


        messageInput.value = "";

    }
);


socket.on(
    "new-message",
    message => {

        if (
            Number(message.conversationId || message.conversation_id) ===
            Number(currentConversationId)
        ) {
            addMessage(message);
        }

    }
);


function escapeHtml(value) {

    const div =
        document.createElement(
            "div"
        );

    div.textContent =
        value || "";

    return div.innerHTML;

}


loadCurrentUser();