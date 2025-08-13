# Live Polling System (Teacher & Student)

A minimal full‑stack implementation for the Intervue.io SDE Intern Assignment (Round 1).  
Tech: **React (Vite)** on the frontend and **Express + Socket.io** on the backend.

## Features (covers "Must Have")
- Teacher can **create a poll** (question + up to 6 options) and broadcast it.
- Students can **join via Poll ID**, see the current question, and **submit an answer**.
- **Real-time** results update via Socket.io for both teacher and students.
- Teacher can **ask a new question** after the previous one is closed.
- Results are shown **after time is up** (default 60s, configurable by teacher per question).
- View live polling results while answering disabled for students; revealed after submit or timer ends.
- Basic persistence in-memory (resets on server restart) – acceptable for assignment scope.

## Nice to Have implemented
- Configurable **time limit** by the teacher per question.

## Quick Start

### 1) Install
Open two terminals:

**Server**
```bash
cd server
npm install
npm run dev
```
Server runs on http://localhost:5000

**Client**
```bash
cd client
npm install
npm run dev
```
Client runs on http://localhost:5173 (Vite default)

> If ports are busy, update them in `server/index.js` and `client/vite.config.js`.

### 2) Use
1. Open the client in the browser. Choose **Teacher** to create a poll. Copy the **Poll ID**.
2. Students choose **Student**, enter the Poll ID to join.
3. Teacher creates a question (with options) and a **time limit**. Click **Start Poll**.
4. Students answer within the time limit. When the timer ends (or all answers received), results reveal.
5. Teacher can click **Ask New Question** to pose a fresh question under the same Poll ID; past results show in the teacher's panel.

### Project Structure
```
live-polling-system/
 ├─ server/ (Express + Socket.io)
 │   ├─ index.js
 │   ├─ package.json
 │   └─ README.md
 └─ client/ (React + Vite)
     ├─ index.html
     ├─ package.json
     ├─ vite.config.js
     └─ src/
         ├─ main.jsx
         ├─ App.jsx
         ├─ components/
         │   ├─ TeacherView.jsx
         │   ├─ StudentView.jsx
         │   ├─ Results.jsx
         │   └─ Countdown.jsx
         ├─ sockets.js
         └─ styles.css
```

### Notes / Choices
- Redux is optional; to keep the code lean, state is local to views and synced by sockets.
- Socket events are namespaced by **pollId**. Server keeps a simple in-memory map:
  - `polls[pollId] = { hostSocketId, students: Set<socketId>, history: [], currentQuestion: {...} }`
- All business rules are enforced server‑side.
- For deployment, you can deploy the **server** on Render/Railway and point the client `VITE_SERVER_URL` env to it.

Good luck!
