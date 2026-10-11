"use strict";


/*
|--------------------------------------------------------------------------
| CAPSU CONNECT
| STUDENT REGISTRATION
|--------------------------------------------------------------------------
*/


let registrationEmail = "";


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

                    showStep(
                        "email"
                    );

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

async function handleEmail(
    event
) {

    event.preventDefault();


    clearMessage(
        "emailError"
    );


    const emailInput =
        document.getElementById(
            "email"
        );


    const button =
        document.getElementById(
            "emailContinueButton"
        );


    const email =
        emailInput
            ?.value
            .trim()
            .toLowerCase();


    /*
    -------------------------------------------------
    VALIDATE EMAIL
    -------------------------------------------------
    */

    if (!email) {

        showMessage(
            "emailError",
            "Email address is required."
        );

        return;

    }


    if (!isValidEmail(email)) {

        showMessage(
            "emailError",
            "Please enter a valid email address."
        );

        return;

    }


    /*
    -------------------------------------------------
    LOADING
    -------------------------------------------------
    */

    button.disabled =
        true;


    button.innerHTML =
        `
        <span>
            Checking...
        </span>
        `;


    try {

        /*
        -------------------------------------------------
        CHECK EMAIL
        -------------------------------------------------
        */

        const response =
            await fetch(
                "https://capsuconnect-api.onrender.com/api/registration/check-email",
                {

                    method:
                        "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify({

                            email

                        })

                }
            );


        const data =
            await parseResponse(
                response
            );


        if (!response.ok) {

            throw new Error(
                data.message ||
                "Unable to verify email."
            );

        }


        /*
        -------------------------------------------------
        SAVE EMAIL
        -------------------------------------------------
        */

        registrationEmail =
            email;


        /*
        -------------------------------------------------
        GO TO PERSONAL
        -------------------------------------------------
        */

        showStep(
            "personal"
        );


    } catch (error) {

        console.error(
            "EMAIL CHECK ERROR:",
            error
        );


        showMessage(
            "emailError",
            error.message ||
            "Unable to verify email."
        );


    } finally {

        button.disabled =
            false;


        button.innerHTML =
            `
            <span>
                Continue
            </span>

            <span>
                →
            </span>
            `;

    }

}


/*
|--------------------------------------------------------------------------
| STEP 2
| PERSONAL INFORMATION
|--------------------------------------------------------------------------
*/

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

        showMessage(
            "registrationError",
            "Class / Section is required."
        );

        focusElement(
            "section"
        );

        return;

    }


    if (
        password.length <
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

        first_name:
            firstName,

        last_name:
            lastName,

        age:
            age,

        birth_date:
            birthDate,

        address:
            address,

        student_id:
            studentId,

        advisor:
            advisor,

        course:
            course,

        year_level:
            yearLevel,

        section:
            section,

        password:
            password

    };


    console.log(
        "REGISTRATION PAYLOAD:",
        {
            ...payload,
            password:
                "[HIDDEN]"
        }
    );


    try {

        const response =
            await fetch(
                "https://capsuconnect-api.onrender.com/api/registration/register",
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

        window.location.href =
            "/pending.html";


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