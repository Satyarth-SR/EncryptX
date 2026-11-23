const BACKEND_URL = "https://encryptx-server.onrender.com";
// =====================================
// ENCRYPTX - FORGOT PASSWORD
// =====================================

// Backend URL
const API_URL = "https://encryptx-server.onrender.com/api/auth";

// Get HTML elements
const emailBox = document.getElementById("emailBox");
const otpBox = document.getElementById("otpBox");
const passwordBox = document.getElementById("passwordBox");
const successBox = document.getElementById("successBox");

const emailInput = document.getElementById("email");
const sendOtpBtn = document.getElementById("sendOtpBtn");
const verifyOtpBtn = document.getElementById("verifyOtpBtn");
const resendOtpBtn = document.getElementById("resendOtpBtn");
const confirmPasswordBtn = document.getElementById("confirmPasswordBtn");

const otpInputs = document.querySelectorAll(".otp-input");

const emailMessage = document.getElementById("emailMessage");
const otpMessage = document.getElementById("otpMessage");
const passwordMessage = document.getElementById("passwordMessage");

const timerElement = document.getElementById("timer");


// Store email and reset token temporarily
let userEmail = "";
let resetToken = null;
let countdownInterval = null;


// =====================================
// FUNCTION: SHOW REQUIRED SCREEN
// =====================================

function showScreen(screen) {

    emailBox.style.display = "none";
    otpBox.style.display = "none";
    passwordBox.style.display = "none";
    successBox.style.display = "none";

    screen.style.display = "block";
}


// =====================================
// FUNCTION: START OTP TIMER
// =====================================

function startTimer() {

    clearInterval(countdownInterval);

    let timeLeft = 300; // 5 minutes

    resendOtpBtn.disabled = true;

    countdownInterval = setInterval(() => {

        let minutes = Math.floor(timeLeft / 60);
        let seconds = timeLeft % 60;

        timerElement.textContent =
            `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

        timeLeft--;

        if (timeLeft <= 0) {

            clearInterval(countdownInterval);

            timerElement.textContent = "OTP expired";

            resendOtpBtn.disabled = false;

        }

    }, 1000);
}


// =====================================
// FUNCTION: RESET OTP INPUTS
// =====================================

function clearOTPInputs() {

    otpInputs.forEach(input => {
        input.value = "";
    });

    otpInputs[0].focus();
}


// =====================================
// STEP 1: SEND OTP
// =====================================

sendOtpBtn.addEventListener("click", async () => {

    userEmail = emailInput.value.trim().toLowerCase();

    emailMessage.textContent = "";

    if (!userEmail) {

        emailMessage.textContent = "Please enter your email.";

        return;
    }

    try {

        sendOtpBtn.disabled = true;
        sendOtpBtn.textContent = "Sending...";

        const response = await fetch(
            `${API_URL}/forgot-password`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: userEmail
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        // Show OTP screen
        showScreen(otpBox);

        otpMessage.textContent = "";

        clearOTPInputs();

        startTimer();

    } catch (error) {

        emailMessage.textContent =
            error.message || "Unable to send OTP.";

    } finally {

        sendOtpBtn.disabled = false;
        sendOtpBtn.textContent = "Send OTP";

    }

});


// =====================================
// STEP 2: OTP INPUT MOVEMENT
// =====================================

otpInputs.forEach((input, index) => {

    input.addEventListener("input", () => {

        input.value = input.value.replace(/\D/g, "").slice(0, 1);

        if (input.value && index < otpInputs.length - 1) {
            otpInputs[index + 1].focus();
        }

    });

    input.addEventListener("keydown", (event) => {

        if (
            event.key === "Backspace" &&
            !input.value &&
            index > 0
        ) {
            otpInputs[index - 1].focus();
        }

    });

});


// =====================================
// STEP 3: VERIFY OTP
// =====================================

verifyOtpBtn.addEventListener("click", async () => {

    otpMessage.textContent = "";

    // Collect all six digits
    const otp = Array.from(otpInputs)
        .map(input => input.value)
        .join("");

    if (otp.length !== 6) {

        otpMessage.textContent = "Enter all 6 OTP digits.";

        return;
    }

    try {

        verifyOtpBtn.disabled = true;
        verifyOtpBtn.textContent = "Verifying...";

        const response = await fetch(
            `${API_URL}/verify-otp`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: userEmail,
                    otp: otp
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        // Save temporary reset token
        resetToken = data.resetToken;

        // Stop timer
        clearInterval(countdownInterval);

        // Show password screen
        showScreen(passwordBox);

    } catch (error) {

        otpMessage.textContent =
            error.message || "OTP verification failed.";

    } finally {

        verifyOtpBtn.disabled = false;
        verifyOtpBtn.textContent = "Verify";

    }

});


// =====================================
// STEP 4: RESEND OTP
// =====================================

resendOtpBtn.addEventListener("click", async () => {

    otpMessage.textContent = "";

    try {

        resendOtpBtn.disabled = true;
        resendOtpBtn.textContent = "Sending...";

        const response = await fetch(
            `${API_URL}/forgot-password`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: userEmail
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        clearOTPInputs();

        startTimer();

        otpMessage.textContent = "A new OTP has been requested.";

    } catch (error) {

        otpMessage.textContent =
            error.message || "Unable to resend OTP.";

        resendOtpBtn.disabled = false;

    } finally {

        resendOtpBtn.textContent = "Resend OTP";

    }

});


// =====================================
// STEP 5: RESET PASSWORD
// =====================================


confirmPasswordBtn.addEventListener("click", async () => {

    passwordMessage.textContent = "";

    const newPasswordValue =
        document.getElementById("newPassword").value;

    const confirmPasswordValue =
        document.getElementById("confirmPassword").value;

    // Check empty fields
    if (!newPasswordValue || !confirmPasswordValue) {
        passwordMessage.textContent = "Please fill both fields.";
        return;
    }

    // Check password matching
    if (newPasswordValue !== confirmPasswordValue) {
        passwordMessage.textContent = "Passwords do not match.";
        return;
    }

    // Check password strength
    const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;

    if (!passwordRegex.test(newPasswordValue)) {
        passwordMessage.textContent =
            "Password must contain 8 characters, one uppercase letter and one number.";
        return;
    }

    // Check OTP verification
    if (!resetToken) {
        passwordMessage.textContent =
            "Please verify your OTP first.";
        return;
    }

    try {
        confirmPasswordBtn.disabled = true;
        confirmPasswordBtn.textContent = "Updating...";

        const response = await fetch(
            `${API_URL}/reset-password`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    resetToken: resetToken,
                    newPassword: newPasswordValue,
                    confirmPassword: confirmPasswordValue
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Password reset failed.");
        }

        // Password successfully changed
        clearInterval(countdownInterval);

        resetToken = null;

        showScreen(successBox);

    } catch (error) {

        passwordMessage.textContent =
            error.message || "Unable to update password.";

    } finally {

        confirmPasswordBtn.disabled = false;
        confirmPasswordBtn.textContent = "Confirm";

    }

});

