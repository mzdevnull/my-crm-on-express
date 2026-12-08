# NORTHSTAR CRM product demo

`demo.mp4` is a 1920×1080, 30 fps premium SaaS product demo. It uses real UI flows from an isolated local test database and fictional records only.

## Demonstrated flow

- User registration, then login
- Dashboard overview
- Projects list, creating a project, and opening its details
- Tasks list, creating a task, and opening its edit/details form
- Clients list and adding a fictional client (the app labels this section “Clients”)
- Finance overview, creating and reviewing an invoice, then creating and reviewing an expense

The Storage navigation item is hidden in the recording and never shown. The app code and business logic were not modified for the demo. The final edit places Projects and Tasks before Clients, matching the requested sequence; the original Playwright capture remains in `screen-recording.webm`. English captions are burned into the video and provided separately in `captions.vtt`. The video contains no voiceover; its only audio is the user-provided Addiction — LONOWN track at a restrained level with fades.

## Files

- `demo.mp4` — final H.264/AAC video
- `screen-recording.webm` — original Playwright browser capture
- `captions.vtt` — English subtitles
- `record-browser.mjs` — browser recording workflow
- `render-video.py` — title cards, captions, transitions, soundtrack, and export

The test account and CRM records were created in a temporary SQLite database outside the project. The music source was supplied locally by the user at `/home/misha/Загрузки/LONOWN, Asenssia - addiction [mp3uk.net].mp3` and is not copied into this folder.
