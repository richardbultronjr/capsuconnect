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

## Brevo transactional email

Registration email OTP and meeting notifications use Brevo through the backend. Configure `BREVO_API_KEY` and `BREVO_FROM_EMAIL` in Render only. The sender must be verified in Brevo. See `BREVO_SETUP.md`.
