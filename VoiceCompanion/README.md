# Voice Companion — prototype
Run `docker compose up --build` and visit http://localhost:3000. No .env or API keys required.
Local alternative: `python -m pip install -r requirements.txt`, then `python -m uvicorn app:app --port 3000`.
Use Chrome or Edge on localhost for microphone testing. Remote microphone access generally requires HTTPS. Speech recognition can depend on browser services and internet access. Typed commands and quick actions are fallbacks.
English, Hindi and Telugu keyword routing is preliminary; other language selections are speech input experiments only. Spoken replies are English. Sarcasm detection is a limited heuristic, not a validated AI model. Calling opens a dialer, file sharing depends on device support, reminders work while the page is active, and messages and SOS are simulations. No actual emergency notifications are sent. Local reminders are stored in browser storage.
Review and extend this scaffold yourself during the hackathon; verify the organizer's rules on AI-generated code and original contributions.
