const BACKEND_URL = "https://encryptx-server.onrender.com";

const loginForm = document.getElementById("loginForm");

const message = document.getElementById("message");

// Check whether user is already logged in
if (sessionStorage.getItem("token")) {
    window.location.replace("dashboard.html");
}

window.addEventListener("pageshow", () => {
    document.getElementById("email").value = "";
    document.getElementById("password").value = "";
});

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {

        const response = await fetch(
            "https://encryptx-server.onrender.com/api/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            }
        );

        const data = await response.json();

        // Display the returned message
        message.textContent = data.message;

        if (response.ok) {
            sessionStorage.setItem("token", data.token);
            // Save logged-in user's ID
            sessionStorage.setItem("userId", data.user.id);

            window.location.replace("dashboard.html");
        }

    } catch (error) {
        // return resizeBy.status(400).json({error: error.message});

        console.error("Login request failed:", error);

        message.textContent =
            "Unable to connect to the server. Please try again.";
    }
})