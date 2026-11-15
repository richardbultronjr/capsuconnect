"use strict";


/*
|--------------------------------------------------------------------------
| CAPSU CONNECT
| STUDENT REGISTRATION
|--------------------------------------------------------------------------
*/


let registrationEmail = "";
const REGISTRATION_API_BASE = "https://capsuconnect-api.onrender.com/api/registration";


/*
|--------------------------------------------------------------------------
| DOM READY
|--------------------------------------------------------------------------
*/

document.addEventListener(
    "DOMContentLoaded",
    () => {

        const emailForm =
            document.getElementById(
                "emailForm"
            );


        const otpForm =
            document.getElementById("otpForm");


        const personalForm =
            document.getElementById(
                "personalForm"
            );


        const registrationForm =
            document.getElementById(
                "registrationForm"
            );


        /*
        -------------------------------------------------
        EMAIL
        -------------------------------------------------
        */

        emailForm?.addEventListener(
            "submit",
            handleEmail
        );


        /*
        -------------------------------------------------
        EMAIL OTP VERIFICATION
        -------------------------------------------------
        */

        otpForm?.addEventListener("submit", handleOtpVerification);
        document.getElementById("resendOtpButton")?.addEventListener("click", handleResendOtp);
        document.getElementById("changeEmailButton")?.addEventListener("click", showEmailEntry);


        /*
        -------------------------------------------------
        PERSONAL
        -------------------------------------------------
        */

        personalForm?.addEventListener(
            "submit",
            handlePersonalInformation
        );


        /*
        -------------------------------------------------
        REGISTRATION
        -------------------------------------------------
        */

        registrationForm?.addEventListener(
            "submit",
            handleRegistration
        );


        /*
        -------------------------------------------------
        BACK TO EMAIL
        -------------------------------------------------
        */

        document
            .getElementById(
                "personalBackButton"
            )
            ?.addEventListener(
                "click",
                () => {

                    showEmailEntry();

                }
            );


        /*
        -------------------------------------------------
        BACK TO PERSONAL
        -------------------------------------------------
        */

        document
            .getElementById(
                "backButton"
            )
            ?.addEventListener(
                "click",
                () => {

                    showStep(
                        "personal"
                    );

                }
            );


        /*
        -------------------------------------------------
        BIRTH DATE
        -------------------------------------------------
        */

        document
            .getElementById(
                "birthDate"
            )
            ?.addEventListener(
                "change",
                calculateAge
            );


        /*
        -------------------------------------------------
        LIMIT BIRTH DATE
        -------------------------------------------------
        */

        setBirthDateMaximum();

    }
);


/*
|--------------------------------------------------------------------------
| STEP 1
| CHECK EMAIL
|--------------------------------------------------------------------------
*/

async function handleEmail(event) {
    event.preventDefault();
    clearMessage("emailError");
    clearMessage("otpError");
    clearMessage("otpStatus");

    const emailInput = document.getElementById("email");
    const button = document.getElementById("emailContinueButton");
    const email = emailInput?.value.trim().toLowerCase();

    if (!email) return showMessage("emailError", "Email address is required.");
    if (!isValidEmail(email)) return showMessage("emailError", "Please enter a valid email address.");

    button.disabled = true;
    button.textContent = "Sending verification code...";

    try {
        const response = await fetch(`${REGISTRATION_API_BASE}/send-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email })
        });
        const data = await parseResponse(response);
        if (!response.ok) throw new Error(data.message || "Unable to send verification email.");

        registrationEmail = email;
        document.getElementById("otpEmailDisplay").textContent = email;
        document.getElementById("emailForm").style.display = "none";
        document.getElementById("otpForm").style.display = "block";
        document.getElementById("emailOtp").value = "";
        showMessage("otpStatus", data.message || "Verification code sent. Check your inbox and spam folder.");
        document.getElementById("emailOtp").focus();
    } catch (error) {
        console.error("SEND EMAIL OTP ERROR:", error);
        showMessage("emailError", error.message || "Unable to send verification email.");
    } finally {
        button.disabled = false;
        button.innerHTML = "<span>Continue</span><span>→</span>";
    }
}

async function handleOtpVerification(event) {
    event.preventDefault();
    clearMessage("otpError");
    clearMessage("otpStatus");

    const email = registrationEmail || document.getElementById("email")?.value.trim().toLowerCase();
    const otpInput = document.getElementById("emailOtp");
    const otp = String(otpInput?.value || "").trim();
    const button = document.getElementById("verifyOtpButton");

    if (!email) return showMessage("otpError", "Enter your email address first.");
    if (!/^\d{6}$/.test(otp)) return showMessage("otpError", "Enter the six-digit code from your email.");

    button.disabled = true;
    button.textContent = "Verifying...";
    try {
        const response = await fetch(`${REGISTRATION_API_BASE}/verify-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, otp })
        });
        const data = await parseResponse(response);
        if (!response.ok) throw new Error(data.message || "Email verification failed.");

        registrationEmail = email;
        document.getElementById("otpForm").style.display = "none";
        otpInput.value = "";
        showStep("personal");
    } catch (error) {
        console.error("EMAIL OTP VERIFICATION ERROR:", error);
        showMessage("otpError", error.message || "Email verification failed.");
    } finally {
        button.disabled = false;
        button.textContent = "Verify email and continue →";
    }
}

async function handleResendOtp() {
    clearMessage("otpError");
    clearMessage("otpStatus");
    const button = document.getElementById("resendOtpButton");
    button.disabled = true;
    button.textContent = "Sending...";
    try {
        const response = await fetch(`${REGISTRATION_API_BASE}/send-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: registrationEmail })
        });
        const data = await parseResponse(response);
        if (!response.ok) throw new Error(data.message || "Unable to resend code.");
        showMessage("otpStatus", data.message || "A new code was sent. Check your inbox and spam folder.");
    } catch (error) {
        showMessage("otpError", error.message || "Unable to resend code.");
    } finally {
        button.disabled = false;
        button.textContent = "Resend code";
    }
}

function showEmailEntry() {
    registrationEmail = "";
    clearMessage("emailError");
    clearMessage("otpError");
    clearMessage("otpStatus");
    const emailForm = document.getElementById("emailForm");
    const otpForm = document.getElementById("otpForm");
    if (emailForm) emailForm.style.display = "block";
    if (otpForm) otpForm.style.display = "none";
    showStep("email");
    document.getElementById("email")?.focus();
}


function handlePersonalInformation(
    event
) {

    event.preventDefault();


    clearMessage(
        "personalError"
    );


    const firstName =
        getValue(
            "firstName"
        );


    const lastName =
        getValue(
            "lastName"
        );

    const phoneInput = getValue("phoneNumber").trim();
    const phoneDigits = phoneInput.replace(/\D/g, "");
    const phoneLocal = phoneDigits.startsWith("63") && phoneDigits.length === 12
        ? phoneDigits.slice(2) : phoneDigits.startsWith("0") && phoneDigits.length === 11
        ? phoneDigits.slice(1) : phoneDigits;
    const phoneNumber = phoneInput ? `+63${phoneLocal}` : "";

    const age =
        Number(
            getValue(
                "age"
            )
        );


    const birthDate =
        getValue(
            "birthDate"
        );


    const address =
        getValue(
            "address"
        );


    /*
    -------------------------------------------------
    FIRST NAME
    -------------------------------------------------
    */

    if (!firstName) {

        showMessage(
            "personalError",
            "First name is required."
        );

        focusElement(
            "firstName"
        );

        return;

    }


    /*
    -------------------------------------------------
    LAST NAME
    -------------------------------------------------
    */

    if (!lastName) {

        showMessage(
            "personalError",
            "Last name is required."
        );

        focusElement(
            "lastName"
        );

        return;

    }


    /*
    -------------------------------------------------
    AGE
    -------------------------------------------------
    */

    if (
        !age ||
        !Number.isInteger(age) ||
        age < 1 ||
        age > 120
    ) {

        showMessage(
            "personalError",
            "Please enter a valid age."
        );

        focusElement(
            "age"
        );

        return;

    }


    /*
    -------------------------------------------------
    BIRTH DATE
    -------------------------------------------------
    */

    if (!birthDate) {

        showMessage(
            "personalError",
            "Birth date is required."
        );

        focusElement(
            "birthDate"
        );

        return;

    }


    /*
    -------------------------------------------------
    VALIDATE BIRTH DATE
    -------------------------------------------------
    */

    const birth =
        parseDate(
            birthDate
        );


    if (!birth) {

        showMessage(
            "personalError",
            "Please enter a valid birth date."
        );

        focusElement(
            "birthDate"
        );

        return;

    }


    const today =
        new Date();


    today.setHours(
        0,
        0,
        0,
        0
    );


    if (
        birth > today
    ) {

        showMessage(
            "personalError",
            "Birth date cannot be in the future."
        );

        focusElement(
            "birthDate"
        );

        return;

    }


    /*
    -------------------------------------------------
    AGE MUST MATCH BIRTH DATE
    -------------------------------------------------
    */

    const calculatedAge =
        calculateAgeFromDate(
            birth
        );


    if (
        calculatedAge !==
        age
    ) {

        showMessage(
            "personalError",
            `The age does not match the birth date. The calculated age is ${calculatedAge}.`
        );

        focusElement(
            "age"
        );

        return;

    }


    /*
    -------------------------------------------------
    ADDRESS
    -------------------------------------------------
    */

    if (!address) {

        showMessage(
            "personalError",
            "Address is required."
        );

        focusElement(
            "address"
        );

        return;

    }


    if (
        address.length <
        5
    ) {

        showMessage(
            "personalError",
            "Please enter your complete address."
        );

        focusElement(
            "address"
        );

        return;

    }


    /*
    -------------------------------------------------
    SUCCESS
    -------------------------------------------------
    */

    showStep(
        "details"
    );

}


/*
|--------------------------------------------------------------------------
| STEP 3
| REGISTRATION
|--------------------------------------------------------------------------
*/


function readSchoolIdImage(inputId) {
    const input = document.getElementById(inputId);
    const file = input?.files?.[0];
    if (!file) return Promise.reject(new Error("Please upload both the front and back of your school ID."));
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) return Promise.reject(new Error("School ID photos must be JPG, PNG, or WEBP images."));
    if (file.size > 15 * 1024 * 1024) return Promise.reject(new Error("Each school ID photo must be 15 MB or smaller."));
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ data: reader.result, file_name: file.name, mime_type: file.type, size: file.size });
        reader.onerror = () => reject(new Error("Unable to read the selected school ID photo."));
        reader.readAsDataURL(file);
    });
}
function setupSchoolIdPreview(inputId, nameId, previewId) {
    const input = document.getElementById(inputId);
    input?.addEventListener("change", () => {
        const file = input.files?.[0];
        const name = document.getElementById(nameId);
        const preview = document.getElementById(previewId);
        if (!file) { if (name) name.textContent = "Choose photo"; if (preview) { preview.hidden = true; preview.removeAttribute("src"); } return; }
        if (name) name.textContent = file.name;
        if (preview) {
            const reader = new FileReader();
            reader.onload = () => { preview.src = reader.result; preview.hidden = false; };
            reader.readAsDataURL(file);
        }
    });
}

async function handleRegistration(
    event
) {

    event.preventDefault();


    clearMessage(
        "registrationError"
    );


    /*
    -------------------------------------------------
    PERSONAL
    -------------------------------------------------
    */

    const firstName =
        getValue(
            "firstName"
        );


    const lastName =
        getValue(
            "lastName"
        );


    const age =
        Number(
            getValue(
                "age"
            )
        );


    const birthDate =
        getValue(
            "birthDate"
        );


    const address =
        getValue(
            "address"
        );


    /*
    -------------------------------------------------
    ACADEMIC
    -------------------------------------------------
    */

    const studentId =
        getValue(
            "studentId"
        );


    const advisor =
        getValue(
            "advisor"
        );


    const course =
        getValue(
            "course"
        );


    const yearLevel =
        getValue(
            "yearLevel"
        );


    const section =
        getValue(
            "section"
        );

    const registrationType = document.getElementById("registrationType")?.value || "student";
    const facultyId = getValue("facultyId");
    const facultyDepartment = getValue("facultyDepartment");


    /*
    -------------------------------------------------
    PASSWORD
    -------------------------------------------------
    */

    const password =
        document
            .getElementById(
                "password"
            )
            ?.value ||
            "";


    const confirmPassword =
        document
            .getElementById(
                "confirmPassword"
            )
            ?.value ||
            "";


    /*
    -------------------------------------------------
    VALIDATION
    -------------------------------------------------
    */

    if (!registrationEmail) {

        showMessage(
            "registrationError",
            "Email information is missing. Please go back and enter your email again."
        );

        return;

    }


    if (!firstName) {

        showMessage(
            "registrationError",
            "First name is required."
        );

        return;

    }


    if (!lastName) {

        showMessage(
            "registrationError",
            "Last name is required."
        );

        return;

    }

    if (phoneNumber && !/^\+639\d{9}$/.test(phoneNumber)) {
        showMessage("registrationError", "Enter 10 digits starting with 9 (example: 9171234567). The +63 prefix is already added.");
        focusElement("phoneNumber");
        return;
    }

    if (
        !age ||
        !Number.isInteger(age) ||
        age < 1 ||
        age > 120
    ) {

        showMessage(
            "registrationError",
            "Please enter a valid age."
        );

        return;

    }


    if (!birthDate) {

        showMessage(
            "registrationError",
            "Birth date is required."
        );

        return;

    }


    if (!address) {

        showMessage(
            "registrationError",
            "Address is required."
        );

        return;

    }


    let schoolIdFront = null, schoolIdBack = null;
    if (registrationType === "student") {
    if (!studentId) {

        showMessage(
            "registrationError",
            "Student ID is required."
        );

        focusElement(
            "studentId"
        );

        return;

    }


    if (!advisor) {

        showMessage(
            "registrationError",
            "Advisor is required."
        );

        focusElement(
            "advisor"
        );

        return;

    }


    if (!course) {

        showMessage(
            "registrationError",
            "Please select your course."
        );

        focusElement(
            "course"
        );

        return;

    }


    if (!yearLevel) {

        showMessage(
            "registrationError",
            "Please select your year level."
        );

        focusElement(
            "yearLevel"
        );

        return;

    }


    if (!section) {
        showMessage("registrationError", "Year and section are required.");
        focusElement("section");
        return;
    }

    try {
        // Assign to the variables declared above so the photos are included in the payload.
        schoolIdFront = await readSchoolIdImage("schoolIdFront");
        schoolIdBack = await readSchoolIdImage("schoolIdBack");
    } catch (uploadError) {
        showMessage("registrationError", uploadError.message);
        return;
    }


    } else {
        if (!facultyId || !facultyDepartment) {
            showMessage("registrationError", "Faculty / Employee ID and department are required.");
            return;
        }
    }

    if (password.length <
        8
    ) {

        showMessage(
            "registrationError",
            "Password must contain at least 8 characters."
        );

        focusElement(
            "password"
        );

        return;

    }


    if (
        password !==
        confirmPassword
    ) {

        showMessage(
            "registrationError",
            "Passwords do not match."
        );

        focusElement(
            "confirmPassword"
        );

        return;

    }


    /*
    -------------------------------------------------
    BUTTON
    -------------------------------------------------
    */

    const button =
        document.getElementById(
            "submitButton"
        );


    button.disabled =
        true;


    button.innerHTML =
        `
        <span>
            Creating account...
        </span>
        `;


    /*
    -------------------------------------------------
    PAYLOAD
    -------------------------------------------------
    */

    const payload = {

        email:
            registrationEmail,

        role: registrationType,
        faculty_id: registrationType === "faculty" ? facultyId : undefined,
        department: registrationType === "faculty" ? facultyDepartment : undefined,

        first_name:
            firstName,

        last_name:
            lastName,

        phone_number: phoneNumber,

        age:
            age,

        birth_date:
            birthDate,

        address:
            address,

        ...(registrationType === "student" ? { student_id: studentId } : {}),

        ...(registrationType === "student" ? { advisor: advisor } : {}),

        ...(registrationType === "student" ? { course: course } : {}),

        ...(registrationType === "student" ? { year_level: yearLevel } : {}),

        ...(registrationType === "student" ? { section: section } : {}),

        ...(registrationType === "student" ? { school_id_front: schoolIdFront } : {}),

        ...(registrationType === "student" ? { school_id_back: schoolIdBack } : {}),

        password:
            password

    };

    // An optional profile photo is stored separately from private ID documents.
    const portraitFile = document.getElementById("registrationPortrait")?.files?.[0];
    if (portraitFile) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(portraitFile.type) || portraitFile.size > 5 * 1024 * 1024) {
            showMessage("registrationError", "Profile photo must be JPG, PNG or WEBP and no larger than 5 MB.");
            return;
        }
        try {
            payload.avatar_image = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve({ data: reader.result, mime_type: portraitFile.type });
                reader.onerror = () => reject(new Error("Unable to read profile photo."));
                reader.readAsDataURL(portraitFile);
            });
        } catch (error) {
            showMessage("registrationError", error.message || "Unable to load profile photo.");
            return;
        }
    }


    // Never log registration payloads: school ID photos are base64 data URLs.
    console.log("Submitting registration", {
        role: payload.role,
        email: payload.email,
        hasFrontIdPhoto: Boolean(payload.school_id_front),
        hasBackIdPhoto: Boolean(payload.school_id_back)
    });


    try {

        const response =
            await fetch(
                `${REGISTRATION_API_BASE}/register`,
                {

                    method:
                        "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify(
                            payload
                        )

                }
            );


        const data =
            await parseResponse(
                response
            );


        if (!response.ok) {

            throw new Error(
                data.message ||
                "Registration failed."
            );

        }


        /*
        -------------------------------------------------
        SUCCESS

        Account remains pending.
        -------------------------------------------------
        */

        const redirect = new URLSearchParams(window.location.search).get("redirect") || "";
        window.location.href = "/pending.html" +
            (/^\/meeting\/[A-Za-z0-9_-]{1,128}(?:\?[^#]*)?$/.test(redirect)
                ? `?redirect=${encodeURIComponent(redirect)}` : "");


    } catch (error) {

        console.error(
            "REGISTRATION ERROR:",
            error
        );


        showMessage(
            "registrationError",
            error.message ||
            "Unable to complete registration."
        );


        button.disabled =
            false;


        button.innerHTML =
            `
            <span>
                Submit Registration
            </span>

            <span>
                →
            </span>
            `;

    }

}


/*
|--------------------------------------------------------------------------
| STEP CONTROL
|--------------------------------------------------------------------------
*/

function showStep(
    step
) {

    const emailStep =
        document.getElementById(
            "emailStep"
        );


    const personalStep =
        document.getElementById(
            "personalStep"
        );


    const detailsStep =
        document.getElementById(
            "detailsStep"
        );


    const progress1 =
        document.getElementById(
            "progress1"
        );


    const progress2 =
        document.getElementById(
            "progress2"
        );


    const progress3 =
        document.getElementById(
            "progress3"
        );


    const progressLine1 =
        document.getElementById(
            "progressLine1"
        );


    const progressLine2 =
        document.getElementById(
            "progressLine2"
        );


    /*
    -------------------------------------------------
    RESET
    -------------------------------------------------
    */

    emailStep?.classList.remove(
        "active"
    );


    personalStep?.classList.remove(
        "active"
    );


    detailsStep?.classList.remove(
        "active"
    );


    progress1?.classList.remove(
        "active"
    );


    progress2?.classList.remove(
        "active"
    );


    progress3?.classList.remove(
        "active"
    );


    progressLine1?.classList.remove(
        "active"
    );


    progressLine2?.classList.remove(
        "active"
    );


    /*
    -------------------------------------------------
    STEP 1
    -------------------------------------------------
    */

    if (
        step ===
        "email"
    ) {

        emailStep?.classList.add(
            "active"
        );


        progress1?.classList.add(
            "active"
        );


        return;

    }


    /*
    -------------------------------------------------
    STEP 2
    -------------------------------------------------
    */

    if (
        step ===
        "personal"
    ) {

        personalStep?.classList.add(
            "active"
        );


        progress1?.classList.add(
            "active"
        );


        progress2?.classList.add(
            "active"
        );


        progressLine1?.classList.add(
            "active"
        );


        return;

    }


    /*
    -------------------------------------------------
    STEP 3
    -------------------------------------------------
    */

    if (
        step ===
        "details"
    ) {

        detailsStep?.classList.add(
            "active"
        );


        progress1?.classList.add(
            "active"
        );


        progress2?.classList.add(
            "active"
        );


        progress3?.classList.add(
            "active"
        );


        progressLine1?.classList.add(
            "active"
        );


        progressLine2?.classList.add(
            "active"
        );

    }

}


/*
|--------------------------------------------------------------------------
| AGE CALCULATION
|--------------------------------------------------------------------------
*/

function calculateAge() {

    const birthDate =
        getValue(
            "birthDate"
        );


    const ageInput =
        document.getElementById(
            "age"
        );


    if (
        !birthDate ||
        !ageInput
    ) {

        return;

    }


    const birth =
        parseDate(
            birthDate
        );


    if (!birth) {

        return;

    }


    const age =
        calculateAgeFromDate(
            birth
        );


    if (
        age >= 1 &&
        age <= 120
    ) {

        ageInput.value =
            age;

    }

}


/*
|--------------------------------------------------------------------------
| CALCULATE AGE FROM DATE
|--------------------------------------------------------------------------
*/

function calculateAgeFromDate(
    birth
) {

    const today =
        new Date();


    let age =
        today.getFullYear() -
        birth.getFullYear();


    const month =
        today.getMonth() -
        birth.getMonth();


    if (
        month < 0 ||
        (
            month === 0 &&
            today.getDate() <
            birth.getDate()
        )
    ) {

        age--;

    }


    return age;

}


/*
|--------------------------------------------------------------------------
| MAX BIRTH DATE
|--------------------------------------------------------------------------
*/

function setBirthDateMaximum() {

    const input =
        document.getElementById(
            "birthDate"
        );


    if (!input) {

        return;

    }


    const today =
        new Date();


    const year =
        today.getFullYear();


    const month =
        String(
            today.getMonth() + 1
        )
            .padStart(
                2,
                "0"
            );


    const day =
        String(
            today.getDate()
        )
            .padStart(
                2,
                "0"
            );


    input.max =
        `${year}-${month}-${day}`;

}


/*
|--------------------------------------------------------------------------
| PARSE DATE
|--------------------------------------------------------------------------
*/

function parseDate(
    value
) {

    if (!value) {

        return null;

    }


    const parts =
        value.split(
            "-"
        );


    if (
        parts.length !==
        3
    ) {

        return null;

    }


    const year =
        Number(
            parts[0]
        );


    const month =
        Number(
            parts[1]
        );


    const day =
        Number(
            parts[2]
        );


    const date =
        new Date(
            year,
            month - 1,
            day
        );


    if (
        date.getFullYear() !==
        year ||
        date.getMonth() !==
        month - 1 ||
        date.getDate() !==
        day
    ) {

        return null;

    }


    date.setHours(
        0,
        0,
        0,
        0
    );


    return date;

}


/*
|--------------------------------------------------------------------------
| GET VALUE
|--------------------------------------------------------------------------
*/

function getValue(
    id
) {

    return (
        document
            .getElementById(
                id
            )
            ?.value
            ?.trim() ||
        ""
    );

}


/*
|--------------------------------------------------------------------------
| FOCUS
|--------------------------------------------------------------------------
*/

function focusElement(
    id
) {

    document
        .getElementById(
            id
        )
        ?.focus();

}


/*
|--------------------------------------------------------------------------
| EMAIL VALIDATION
|--------------------------------------------------------------------------
*/

function isValidEmail(
    email
) {

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        .test(email);

}


/*
|--------------------------------------------------------------------------
| RESPONSE PARSER
|--------------------------------------------------------------------------
*/

async function parseResponse(
    response
) {

    const text =
        await response.text();


    if (!text) {

        return {};

    }


    try {

        return JSON.parse(
            text
        );

    } catch (error) {

        console.error(
            "INVALID SERVER RESPONSE:",
            text
        );


        throw new Error(
            "Server returned an invalid response."
        );

    }

}


/*
|--------------------------------------------------------------------------
| ERROR MESSAGE
|--------------------------------------------------------------------------
*/

function showMessage(
    id,
    message
) {

    const element =
        document.getElementById(
            id
        );


    if (element) {

        element.textContent =
            message || "";
    }

}


/*
|--------------------------------------------------------------------------
| CLEAR MESSAGE
|--------------------------------------------------------------------------
*/

function clearMessage(
    id
) {

    showMessage(
        id,
        ""
    );

}

// School ID front/back previews
document.addEventListener("DOMContentLoaded", () => {
    setupSchoolIdPreview("schoolIdFront", "schoolIdFrontName", "schoolIdFrontPreview");
    setupSchoolIdPreview("schoolIdBack", "schoolIdBackName", "schoolIdBackPreview");
    document.getElementById("registrationPortrait")?.addEventListener("change", event => {
        const image = document.getElementById("registrationPortraitPreview");
        const file = event.target.files?.[0];
        if (!image) return;
        if (image.dataset.objectUrl) URL.revokeObjectURL(image.dataset.objectUrl);
        image.hidden = !file;
        if (file) { const url = URL.createObjectURL(file); image.src = url; image.dataset.objectUrl = url; }
        else { image.removeAttribute("src"); image.dataset.objectUrl = ""; }
    });
});

document.addEventListener("DOMContentLoaded", () => {
  const type = document.getElementById("registrationType");
  const studentFields = document.getElementById("studentAcademicFields");
  const facultyFields = document.getElementById("facultyAcademicFields");
  const help = document.getElementById("registrationTypeHelp");
  function updateRegistrationType() {
    const isFaculty = type?.value === "faculty";
    if (studentFields) studentFields.hidden = isFaculty;
    if (facultyFields) facultyFields.hidden = !isFaculty;
    if (help) help.textContent = isFaculty
      ? "Register as faculty or a teacher using your employee ID and department."
      : "Register as a student using your course and school ID information.";
    ["studentId","advisor","course","yearLevel","section","schoolIdFront","schoolIdBack"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.required = !isFaculty;
    });
    ["facultyId","facultyDepartment"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.required = isFaculty;
    });
  }
  type?.addEventListener("change", updateRegistrationType);
  updateRegistrationType();
});
