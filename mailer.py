import json
import os
import urllib.request
from dotenv import load_dotenv

load_dotenv()

BREVO_API_KEY = os.environ.get("BREVO_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "")


def send_email(to: str, subject: str, text: str) -> None:
    # without an API key (on my laptop) just show the email in the terminal
    if not BREVO_API_KEY:
        print(f"\n--- Email to {to} ---\n{subject}\n{text}\n", flush=True)
        return

    data = {
        "sender": {"name": "Hostel Expense Splitter", "email": SENDER_EMAIL},
        "to": [{"email": to}],
        "subject": subject,
        "textContent": text,
    }
    request = urllib.request.Request(
        "https://api.brevo.com/v3/smtp/email",
        data=json.dumps(data).encode(),
        headers={"api-key": BREVO_API_KEY, "Content-Type": "application/json"},
    )
    try:
        urllib.request.urlopen(request, timeout=15).close()
    except OSError as error:
        print("Could not send the email:", error, flush=True)
