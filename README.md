# CognIQ — AI Medical Scribe

CognIQ is a React Native (Expo) app that lets doctors sign in, manage patients, start a visit, record audio, convert speech → text, and auto-fill SOAP notes for editing and sending to a Chrome extension.

---

## Tech Stack

### Frontend (Mobile)
- Expo + React Native
- expo-router (file-based routing)
- Supabase Auth + Supabase Postgres (patients/doctors tables)
- expo-av (audio recording)
- react-native-safe-area-context (safe area spacing)
- @expo/vector-icons (icons)

### Backend (Local)
- Python API server (FastAPI)
- Speech-to-text using **Whisper** via Hugging Face Transformers pipeline
  - Model: `openai/whisper-tiny`
  - Audio capture handled by the app, transcription handled by backend

---

## Current App Flow

1. **Sign Up / Sign In (Supabase Auth)**
2. **Home**
   - “Quick Record” (starts recording without pre-selecting a patient)
   - “Today’s Patients” list (selected patient → Start Visit button appears)
   - “All Patients” list with A–Z index and `+` to add to Today’s list
3. **Record Visit**
   - Starts recording immediately
   - Pause / Resume
   - Stop & Generate Note → uploads audio to backend → gets transcript jobId
4. **Note (SOAP)**
   - Loading screen while transcription completes
   - Shows 4 SOAP sections as editable text boxes
   - “Edit Note” toggles editable mode
   - “Reassign” lets you choose another patient from All Patients modal
   - “Send to Chrome Extension” navigates to Send page
5. **Send**
   - Shows actions like Copy/Send/Mark signed
   - Uses UI status (color + message) instead of alerts/popups

---

## Project Structure (Important Files)

```text
CognIQ/
  app/
    _layout.js
    auth/
      signin.js
      signup.js
    tabs/
      home.js
    visit/
      record.js
      note.js
      send.js
  supabaseClient.js
  app.json
  package.json
```

---

## Supabase Setup

### 1) Create Supabase Project

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` (publishable / anon key)

### 2) Add env vars
Create `.env` (or `.env.local`) at the project root:

```bash
EXPO_PUBLIC_SUPABASE_URL=your_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

Restart Expo after changes:

npx expo start -c

### 3) Tables
	- patients table
	•	columns: id, patient_name, dob 
	- doctors table
	•	doctor profile data will be inserted after auth signup

Note: Supabase Auth stores passwords securely in its auth system. We do NOT store passwords in our tables.

---
## Add Patient Feature (All Patients)

When using the **All Patients** tab:

- Users can search patients by name.
- If no patient matches the search, the UI shows an option to **Add Patient**.
- On submit, the app inserts the new patient into the Supabase `patients` table
  (columns: `patient_name`, `dob`).
- After a successful insert:
  - the list refreshes automatically
  - the newly added patient becomes visible in **All Patients**
  - the patient can then be added to **Today’s Patients** using the `+` button

### Supabase RLS Note
To support inserting new patients, an **INSERT RLS policy** was added for the `patients` table
(allowing authenticated users to insert rows).

---

## Audio Recording (Frontend)

Recording is done with `expo-av` in:

- `app/visit/record.js`

**Features implemented:**

- Auto-start recording on load
- Pause / resume
- Reliable timer (using `Date.now()` + interval)
- Wave animation (UI only)
- Stop & upload as `multipart/form-data`

---

## Speech-to-Text (Backend)

We initially explored Soniox, but moved to a fully working local approach:

✅ **Whisper via Hugging Face Transformers**

- `pipeline("automatic-speech-recognition", model="openai/whisper-tiny")`

**Backend responsibilities:**

- Accept uploaded audio
- Transcribe to text
- Return transcript (or job-based polling if you kept that pattern)

---

## Running the App

### Install dependencies

```bash
npm install
```

Run in Expo Go (basic)

```bash
npx expo start
```
---

## Home Screen Features

### Tabs
- Today’s Patients
- All Patients

### All Patients
- Fetches from Supabase `patients`
- A–Z index on right side
- `+` adds patient to Today list

### Today’s Patients
- Shows only patients added
- Selecting a patient highlights the card
- **Start Visit** button appears at bottom after selection

### Quick Record
- Starts recording immediately
- On stop, prompts to assign a patient before saving (UI like your reference)

---

### Next Steps (Planned)

#### Patients management
- “Add patient” UI + insert into Supabase
- Persist Today’s Patients selection in DB (not just in state)

#### Quick Record flow
- Record → stop → show modal “Assign patient before saving”

#### Notes
- Save SOAP notes in DB mapped to patient + doctor + visit timestamp

#### Chrome extension integration
- Real send payload instead of placeholder status UI

---

### Notes on Security
- Passwords are handled by Supabase Auth, not stored in app tables.
- Supabase anon key is safe to embed in client apps (with correct RLS).
- Enable/validate Row Level Security (RLS) as we expand doctor/patient access rules.
