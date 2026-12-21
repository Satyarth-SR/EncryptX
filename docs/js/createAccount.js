const BACKEND_URL = "https://encryptx-server.onrender.com";

const form = document.getElementById("createAccountForm");

const message = document.getElementById("message");

// Prevent logged-in users from accessing create account page
if (sessionStorage.getItem("token")) {
    window.location.replace("dashboard.html");
}

form.addEventListener("submit", async(event) => {

    event.preventDefault();

    const fullName = document.getElementById("fullName").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
        message.textContent = "Password does not match!";
        return;
    }

    try {
        const response = await fetch(
            "https://encryptx-server.onrender.com/api/register",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    fullName,email,password,confirmPassword
                })
            }
        );

        const data = await response.json();

        message.textContent = data.message;

        if (response.ok) {
            form.reset();
            setTimeout(() => {
                message.textContent = " ";
            },3000);
        }

        window.location.replace("login.html");

    } catch (error) {
        console.error("Registration request failed:", error);

        message.textContent ="Unable to connect to the server. Please try again.";
    }
})

