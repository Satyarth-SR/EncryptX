const BACKEND_URL = "https://encryptx-server.onrender.com";

const chatlist = document.querySelector(".chat-list");
// const chatItem = document.querySelectorAll(".chat-item");
const chatWindow = document.querySelector(".chat-window");
const backBtn = document.querySelector(".chat-window-header i");
const logoutBtn = document.querySelector(".logout-btn");

const chatSection = document.querySelector(".chat-section");
const userlist = document.querySelector(".userlist");
const menuBtn = document.getElementById("menuBtn");

const navButtons = document.querySelectorAll(".userlist .box");

const contactsPage = document.getElementById("contactsPage");
const profilePage = document.getElementById("profilePage");

const backPageBtn = document.querySelectorAll(".back-page");

// Selected friend's information
let selectedFriendId = null;

const selectedFriendName = document.getElementById("selectedFriendName");
const selectedFriendProfile = document.getElementById("selectedFriendProfile");

// Message input and send button
const messageInput = document.getElementById("messageInput");
const sendMessageBtn = document.getElementById("sendMessageBtn");

// Message container
const chatMessages = document.getElementById("chatMessages");

// Store the currently selected conversation ID
let selectedConversationId = null;

// Backend API URL
const API_URL = "https://encryptx-server.onrender.com/api/contacts";

// Get login token from localStorage
// const token = sessionStorage.getItem("token");

// Get logged-in user's ID
let loggedInUserId = sessionStorage.getItem("userId");



// Connect frontend to Socket.IO backend
// Get logged-in user's JWT token
const token = sessionStorage.getItem("token");

// Check whether the user is logged in
if (!token) {
    window.location.replace("login.html");
}

// Connect using JWT authentication
const socket = io("https://encryptx-server.onrender.com", {
    auth: {
        token: token
    }
});

// Successful connection
socket.on("connect", () => {
    console.log("Authenticated Socket Connected:", socket.id);
});

// Connection error
socket.on("connect_error", (error) => {
    console.error("Socket Authentication Error:", error.message);
});

// Disconnection
socket.on("disconnect", () => {
    console.log("Socket Disconnected");
});

// Check whether connection is successful
socket.on("connect", () => {
    console.log("Socket connected successfully:", socket.id);
});

// Check connection errors
socket.on("connect_error", (error) => {
    console.error("Socket connection error:", error.message);
});

// Check when connection is lost
socket.on("disconnect", () => {
    console.log("Socket disconnected");
});


// Listen for incoming messages
socket.on("receiveMessage", (message) => {

    console.log("New message received:", message);

    // Check whether the message belongs to the open conversation
    if (
        selectedConversationId &&
        message.conversation.toString() === selectedConversationId.toString()
    ) {

        // Get the current message date
        const currentDate = formatMessageDate(message.createdAt);

        // Find the last date separator
        const dateSeparators = chatMessages.querySelectorAll(".date");

        const lastDate = dateSeparators.length > 0
            ? dateSeparators[dateSeparators.length - 1]
            : null;

        // Add date separator if the date has changed
        if (!lastDate || lastDate.textContent !== currentDate) {

            const dateDiv = document.createElement("div");

            dateDiv.className = "date";
            dateDiv.textContent = currentDate;

            chatMessages.appendChild(dateDiv);
        }

        // Display the incoming message
        appendMessage(message);

        // Scroll to latest message
        chatMessages.scrollTop = chatMessages.scrollHeight;

    }

});


// Logout button function
const logoutButton = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("userId");
    sessionStorage.removeItem("googleProfileName");
    sessionStorage.removeItem("googleProfileEmail");
    sessionStorage.removeItem("googleProfilePicture");
    window.location.replace("login.html");
};

logoutBtn.addEventListener("click", logoutButton);


// Check whether the device is mobile
const isMobile = () => {
    return window.innerWidth <= 480;
};


// Open and close the menu on mobile
menuBtn.addEventListener("click", () => {

    if (isMobile()) {
        userlist.classList.toggle("mobile-menu-open");
    }

});


// Open the selected page
const openPage = (page) => {

    // Hide chat list and chat window
    chatlist.style.display = "none";
    chatWindow.style.display = "none";

    // Hide all pages first
    document.querySelectorAll(".page-view").forEach((view) => {
        view.classList.remove("active");
    });

    // Show the selected page
    chatSection.classList.add("page-active");
    page.classList.add("active");

    // Close mobile menu
    userlist.classList.remove("mobile-menu-open");

};


// Return to chats
const showChats = () => {

    // Hide Contacts and Profile
    document.querySelectorAll(".page-view").forEach((view) => {
        view.classList.remove("active");
    });

    // Remove page mode
    chatSection.classList.remove("page-active");

    // Show chat list
    chatlist.style.display = "flex";

    // Show chat window on laptop, hide it on mobile
    if (isMobile()) {
        chatWindow.style.display = "none";
    }
    else {
        chatWindow.style.display = "flex";
    }

    // Close mobile menu
    userlist.classList.remove("mobile-menu-open");

};


// Sidebar navigation
navButtons.forEach((button) => {

    button.addEventListener("click", () => {

        const selectedView = button.dataset.view;

        if (selectedView === "chats") {

            showChats();

        }
        else if (selectedView === "contacts") {

            openPage(contactsPage);

        }
        else if (selectedView === "profile") {

            openPage(profilePage);

        }

    });

});


// Back button inside Contacts and Profile pages
backPageBtn.forEach((button) => {

    button.addEventListener("click", showChats);

});


// Open chat when a user is clicked
const openchatWindow = () => {

    if (isMobile()) {

        chatlist.style.display = "none";
        chatWindow.style.display = "flex";

    }

};

// Open chat when a friend is clicked
const chatItems = document.getElementById("chatItems");

if (chatItems) {

    chatItems.addEventListener("click", async (event) => {

        const selectedChat = event.target.closest(".chat-item");

        if (!selectedChat) return;

        // Get selected friend's ID and name
        const selectedFriendId = selectedChat.dataset.id;
        const friendName = selectedChat.dataset.name;

        // Update chat header
        if (selectedFriendName) {
            selectedFriendName.textContent = friendName;
        }

        if (selectedFriendProfile) {
            selectedFriendProfile.textContent =
                friendName.charAt(0).toUpperCase();
        }

        // Open chat window
        openchatWindow();

        // Get JWT token from localStorage
        const token = sessionStorage.getItem("token");

        try {

            // Create or retrieve conversation
            const response = await fetch(
                "https://encryptx-server.onrender.com/api/conversations",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },

                    body: JSON.stringify({
                        friendId: selectedFriendId
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to open conversation");
            }

            // Save conversation ID
            selectedConversationId = data.conversation._id;
            await loadMessages();

            console.log("Conversation ID:", selectedConversationId);

        } catch (error) {

            console.error("Conversation Error:", error);
            alert(error.message);

        }

    });

}


// Back button inside chat window on mobile
const closechatWindow = () => {

    chatWindow.style.display = "none";
    chatlist.style.display = "flex";

};

if (backBtn) {
    backBtn.addEventListener("click", closechatWindow);
}


// Search contacts by name
// Contacts elements
const contactSearch = document.getElementById("contactSearch");
const contactResults = document.getElementById("contactResults");

// Store friends' IDs
let myContacts = [];


// Get all existing friends
const loadContacts = async () => {

    try {

        console.log("Loading contacts...");
        console.log("API URL:", API_URL);
        console.log("Token available:", !!token);

        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        myContacts = data.contacts.map((item) => item.contact._id);

        // Display friends in Contacts page
        displayContacts(data.contacts);

        // Display friends in Chat List
        displayChatList(data.contacts);

    }
    catch (error) {
        console.log("Load Contacts Error:", error);
    }

};

// Load previous messages of selected conversation
const loadMessages = async () => {

    // Check whether a conversation is selected
    if (!selectedConversationId) {
        return;
    }

    const token = sessionStorage.getItem("token");

    try {

        const response = await fetch(
            `https://encryptx-server.onrender.com/api/messages/${selectedConversationId}`,
            {
                method: "GET",

                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to load messages");
        }

        console.log("Messages:", data);

        // Display messages
        displayMessages(data.messages || data.data || []);

    } catch (error) {

        console.error("Load Messages Error:", error);
        alert(error.message);

    }
};

// Format date for chat separator
const formatMessageDate = (date) => {

    const messageDate = new Date(date);
    const today = new Date();

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const isSameDay = (date1, date2) => {
        return (
            date1.getDate() === date2.getDate() &&
            date1.getMonth() === date2.getMonth() &&
            date1.getFullYear() === date2.getFullYear()
        );
    };

    if (isSameDay(messageDate, today)) {
        return "Today";
    }

    if (isSameDay(messageDate, yesterday)) {
        return "Yesterday";
    }

    return messageDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
};

// Display messages inside chat window
const displayMessages = (messages) => {

    // Clear old messages
    chatMessages.innerHTML = "";

    let previousDate = "";

    messages.forEach((message) => {

        // Get formatted date of current message
        const currentDate = formatMessageDate(message.createdAt);

        // Add date separator if the date has changed
        if (currentDate !== previousDate) {

            const dateDiv = document.createElement("div");

            dateDiv.className = "date";
            dateDiv.textContent = currentDate;

            chatMessages.appendChild(dateDiv);

            previousDate = currentDate;
        }

        // Check whether message was sent by logged-in user
        const senderId = message.sender._id || message.sender;

        const isSent = senderId.toString() === loggedInUserId.toString();

        // Create message div
        const messageDiv = document.createElement("div");

        messageDiv.className = isSent
            ? "message sent"
            : "message received";

        // Create message text
        const messageText = document.createElement("p");
        messageText.textContent = message.text;

        // Create message time
        const messageTime = document.createElement("span");

        const time = new Date(message.createdAt);

        messageTime.textContent = time.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });

        // Add text and time
        messageDiv.append(messageText, messageTime);

        // Add message to chat window
        chatMessages.appendChild(messageDiv);

    });

    // Automatically scroll to latest message
    chatMessages.scrollTop = chatMessages.scrollHeight;
};


// Display one message in the chat window
const appendMessage = (message) => {

    const loggedInUserId = sessionStorage.getItem("userId");

    // Identify whether the message was sent by the logged-in user
    const senderId = message.sender._id || message.sender;

    const isSent = senderId.toString() === loggedInUserId;

    // Create message container
    const messageDiv = document.createElement("div");

    messageDiv.className = isSent
        ? "message sent"
        : "message received";

    // Create message text
    const messageText = document.createElement("p");
    messageText.textContent = message.text;

    // Create message time
    const messageTime = document.createElement("span");

    const time = new Date(message.createdAt);

    messageTime.textContent = time.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });

    // Add text and time
    messageDiv.append(messageText, messageTime);

    // Append message to chat window
    chatMessages.appendChild(messageDiv);

    // Scroll to latest message
    chatMessages.scrollTop = chatMessages.scrollHeight;
};



// Send message to selected friend
const sendMessage = async () => {

    const text = messageInput.value.trim();

    // Check if a conversation is selected
    if (!selectedConversationId) {
        alert("Please select a friend first");
        return;
    }

    // Prevent empty messages
    if (!text) {
        return;
    }

    const token = sessionStorage.getItem("token");

    try {

        const response = await fetch(
            `https://encryptx-server.onrender.com/api/messages/${selectedConversationId}`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({
                    text: text
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Message sending failed");
        }

        // Clear input
        messageInput.value = "";

        // Reload messages
        // await loadMessages();

        // Display the sent message immediately
        // appendMessage(data.data);
        const message = data.data;
        const currentDate = formatMessageDate(message.createdAt);

        const dateSeparators = chatMessages.querySelectorAll(".date");

        const lastDate = dateSeparators.length > 0
            ? dateSeparators[dateSeparators.length - 1]
            : null;

        if (!lastDate || lastDate.textContent !== currentDate) {
            const dateDiv = document.createElement("div");
            dateDiv.className = "date";
            dateDiv.textContent = currentDate;

            chatMessages.appendChild(dateDiv);
        }

        appendMessage(message);
        chatMessages.scrollTop = chatMessages.scrollHeight;

    } catch (error) {

        console.error("Send Message Error:", error);
        alert(error.message);

    }
};

// Send message when clicking the send icon
sendMessageBtn.addEventListener("click", sendMessage);

// Send message when pressing Enter
messageInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        sendMessage();
    }

});

// Display friends
const displayContacts = (contacts) => {

    contactResults.innerHTML = "";

    if (contacts.length === 0) {
        contactResults.textContent = "No friends found";
        return;
    }

    contacts.forEach((item) => {

        const friend = item.contact;

        const card = document.createElement("div");
        card.className = "contact-card";

        const name = document.createElement("span");
        name.textContent = friend.fullName;

        const email = document.createElement("span");
        email.textContent = friend.email;

        const removeBtn = document.createElement("button");
        removeBtn.textContent = "Remove Friend";

        removeBtn.addEventListener("click", () => {
            removeFriend(friend._id);
        });

        card.append(name, email, removeBtn);
        contactResults.appendChild(card);

    });

};

// Display friends in the main chat list
const displayChatList = (contacts) => {

    const chatItems = document.querySelector(".chat-items");

    if (!chatItems) {
        return;
    }

    // Clear old dummy chat items
    chatItems.innerHTML = "";

    // Check whether friends exist
    if (contacts.length === 0) {
        chatItems.textContent = "No friends added yet";
        return;
    }

    // Display every friend
    contacts.forEach((item) => {

        const friend = item.contact;

        // Main chat item
        const chatItem = document.createElement("div");
        chatItem.className = "chat-item";
        chatItem.dataset.name = friend.fullName;
        chatItem.dataset.id = friend._id;

        // Profile circle
        const profile = document.createElement("div");
        profile.className = "profile";

        // Show first letter of friend's name
        profile.textContent = friend.fullName.charAt(0).toUpperCase();

        // Chat information container
        const chatInfo = document.createElement("div");
        chatInfo.className = "chat-info";

        // Friend name
        const chatName = document.createElement("div");
        chatName.className = "chat-name";

        const name = document.createElement("h4");
        name.className = "chat-name-text";
        name.textContent = friend.fullName;

        chatName.appendChild(name);

        // New message notification
        const newMsg = document.createElement("span");
        newMsg.className = "new-msg";

        // Initially no unread messages
        newMsg.style.display = "none";

        // Add elements together
        chatInfo.appendChild(chatName);
        chatItem.append(profile, chatInfo, newMsg);

        // Add chat item to chat list
        chatItems.appendChild(chatItem);

    });

};

// Search users
const searchUsers = async (searchText) => {

    try {

        const response = await fetch(
            `${API_URL}/search?search=${encodeURIComponent(searchText)}`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        displaySearchResults(data.users);

    }
    catch (error) {
        console.log("Search Users Error:", error);
    }

};


// Display search results
const displaySearchResults = (users) => {

    contactResults.innerHTML = "";

    if (users.length === 0) {
        contactResults.textContent = "No users found";
        return;
    }

    users.forEach((user) => {

        const card = document.createElement("div");
        card.className = "contact-card";

        const name = document.createElement("span");
        name.textContent = user.fullName;

        const email = document.createElement("span");
        email.textContent = user.email;

        const addBtn = document.createElement("button");

        // Check whether this user is already a friend
        const alreadyFriend = myContacts.includes(user._id);

        if (alreadyFriend) {

            addBtn.textContent = "Already Added";
            addBtn.disabled = true;

        }
        else {

            addBtn.textContent = "Add Friend";

            addBtn.addEventListener("click", () => {
                addFriend(user._id);
            });

        }

        card.append(name, email, addBtn);
        contactResults.appendChild(card);

    });

};


// Add friend
const addFriend = async (contactId) => {

    try {

        const response = await fetch(`${API_URL}/add`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                contactId: contactId
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        alert("Friend added successfully!");

        await loadContacts();

        if (contactSearch.value.trim() !== "") {
            await searchUsers(contactSearch.value.trim());
        }

    }
    catch (error) {
        alert(error.message);
        console.log("Add Friend Error:", error);
    }

};


// Remove friend
const removeFriend = async (contactId) => {

    const confirmRemove = confirm("Are you sure you want to remove this friend?");

    if (!confirmRemove) {
        return;
    }

    try {

        const response = await fetch(`${API_URL}/${contactId}`, {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        alert("Friend removed successfully!");

        await loadContacts();

    }
    catch (error) {
        alert(error.message);
        console.log("Remove Friend Error:", error);
    }

};


// Search when user types
if (contactSearch) {

    contactSearch.addEventListener("input", () => {

        const searchText = contactSearch.value.trim();

        if (searchText === "") {
            loadContacts();
        }
        else {
            searchUsers(searchText);
        }

    });

}

// Load friends after all functions are defined
if (contactResults && token) {
    loadContacts();
}


// Load logged-in user's profile information
const loadProfile = async () => {

    try {

        // Get JWT token from localStorage
        const token = sessionStorage.getItem("token");

        if (!token) {
            window.location.href = "login.html";
            return;
        }

        // Request logged-in user's details from backend
        const response = await fetch("https://encryptx-server.onrender.com/api/me", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        // Get user's name and email from database
        const profileName = data.user.fullName;
        const profileEmail = data.user.email;

        // Display user's name
        const profileNameElement = document.getElementById("profileName");
        const detailNameElement = document.getElementById("detailName");

        if (profileNameElement) {
            profileNameElement.textContent = profileName;
        }

        if (detailNameElement) {
            detailNameElement.textContent = profileName;
        }

        // Display user's email
        const profileEmailElement = document.getElementById("profileEmail");
        const detailEmailElement = document.getElementById("detailEmail");

        if (profileEmailElement) {
            profileEmailElement.textContent = profileEmail;
        }

        if (detailEmailElement) {
            detailEmailElement.textContent = profileEmail;
        }

    }
    catch (error) {

        console.log("Profile Error:", error);

    }

};


// Load profile when dashboard opens
loadProfile();


// Default profile image if image fails to load
const profileImage = document.getElementById("profileImage");

if (profileImage) {

    profileImage.addEventListener("error", (event) => {

        event.target.onerror = null;

        event.target.src =
            "https://www.gravatar.com/avatar/?d=mp&s=200";

    });

}

// Adjust layout when screen size changes
window.addEventListener("resize", () => {

    userlist.classList.remove("mobile-menu-open");

    if (isMobile()) {

        if (!chatSection.classList.contains("page-active")) {

            chatlist.style.display = "flex";
            chatWindow.style.display = "none";

        }

    }
    else {

        chatlist.style.display = "flex";
        chatWindow.style.display = "flex";

    }

});

// Check authentication whenever dashboard becomes visible
window.addEventListener("pageshow", () => {

    const currentToken = sessionStorage.getItem("token");

    if (!currentToken) {
        window.location.replace("login.html");
    }

});