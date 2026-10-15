Open Chrome.
Go to:

chrome://flags

Find :
Insecure origins treated as secure.

Set it to Enabled.
In the text box, enter your current server origin:
 
Click Relaunch.

Then open:

http://10.36.246.85:3000

and try the meeting again.

## Resend update

This revision adds backend Resend support for email OTP registration and meeting emails/reminders. Configure `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in Render only; for sending to student recipients, use a Resend-verified sender domain. Details are in `RESEND_SETUP.md`.
