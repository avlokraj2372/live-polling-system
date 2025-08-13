import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import { v4 as uuidv4 } from "uuid";

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET","POST"] }
});

const PORT = process.env.PORT || 5000;

/**
 * In-memory store
 * pollId: {
 *   hostSocketId: string,
 *   students: Set<string>,
 *   history: [ { question, options, timeLimit, results: {optionIndex: count}, startedAt, endedAt } ],
 *   current: {
 *     id, question, options, timeLimit, expiresAt, answers: { socketId: optionIndex }
 *   }
 * }
 */
const polls = new Map();

// simple health
app.get("/", (_req, res) => res.json({ ok: true }));

// REST create poll to obtain pollId (for teacher)
app.post("/api/polls", (req, res) => {
  const pollId = (req.body?.pollId || uuidv4()).slice(0, 6).toUpperCase();
  if (!polls.has(pollId)) {
    polls.set(pollId, {
      hostSocketId: null,
      students: new Set(),
      history: [],
      current: null,
    });
  }
  res.json({ pollId });
});

io.on("connection", (socket) => {
  // teacher joins room
  socket.on("teacher:join", ({ pollId }) => {
    let poll = polls.get(pollId);
    if (!poll) {
      poll = {
        hostSocketId: socket.id,
        students: new Set(),
        history: [],
        current: null,
      };
      polls.set(pollId, poll);
    } else {
      poll.hostSocketId = socket.id;
    }
    socket.join(pollId);
    socket.emit("teacher:joined", { pollId, history: poll.history });
  });

  // student joins room
  socket.on("student:join", ({ pollId, name }) => {
    const poll = polls.get(pollId);
    if (!poll) {
      socket.emit("error", { message: "Invalid Poll ID" });
      return;
    }
    poll.students.add(socket.id);
    socket.data.name = name || "Student";
    socket.join(pollId);

    // send current question if active, but without results
    if (poll.current) {
      const { id, question, options, timeLimit, expiresAt } = poll.current;
      socket.emit("poll:question", { id, question, options, timeLimit, expiresAt });
    }
    io.to(pollId).emit("students:count", { count: poll.students.size });
  });

  // teacher starts a new question
  socket.on("poll:start", ({ pollId, question, options, timeLimit = 60 }) => {
    const poll = polls.get(pollId);
    if (!poll) return;
    if (poll.hostSocketId !== socket.id) return; // only teacher

    const id = uuidv4().slice(0,8);
    const expiresAt = Date.now() + timeLimit * 1000;
    poll.current = {
      id, question, options, timeLimit, expiresAt,
      answers: {}
    };

    io.to(pollId).emit("poll:question", { id, question, options, timeLimit, expiresAt });

    // schedule end
    setTimeout(() => endPoll(pollId, id), timeLimit * 1000 + 50);
  });

  // student submits answer
  socket.on("poll:answer", ({ pollId, questionId, optionIndex }) => {
    const poll = polls.get(pollId);
    if (!poll || !poll.current || poll.current.id !== questionId) return;

    // prevent answers after time
    if (Date.now() > poll.current.expiresAt) return;

    poll.current.answers[socket.id] = optionIndex;

    // live partial counts for teacher only
    const partial = aggregateResults(poll.current.options, poll.current.answers);
    if (poll.hostSocketId) {
      io.to(poll.hostSocketId).emit("poll:partial", { counts: partial, total: Object.keys(poll.current.answers).length });
    }
  });

  // teacher ends early
  socket.on("poll:end", ({ pollId }) => {
    const poll = polls.get(pollId);
    if (!poll || poll.hostSocketId !== socket.id || !poll.current) return;
    endPoll(pollId, poll.current.id);
  });

  socket.on("disconnect", () => {
    // remove from any poll
    for (const [pollId, poll] of polls.entries()) {
      if (poll.students.has(socket.id)) {
        poll.students.delete(socket.id);
        io.to(pollId).emit("students:count", { count: poll.students.size });
      }
      if (poll.hostSocketId === socket.id) {
        poll.hostSocketId = null;
      }
    }
  });
});

function aggregateResults(options, answers) {
  const counts = Array(options.length).fill(0);
  for (const idx of Object.values(answers)) {
    if (Number.isInteger(idx) && idx >= 0 && idx < options.length) counts[idx]++;
  }
  return counts;
}

function endPoll(pollId, questionId) {
  const poll = polls.get(pollId);
  if (!poll || !poll.current || poll.current.id !== questionId) return;
  const { question, options, timeLimit, answers, expiresAt } = poll.current;
  const results = aggregateResults(options, answers);
  const endedAt = Date.now();
  poll.history.push({ question, options, timeLimit, results, startedAt: expiresAt - timeLimit*1000, endedAt });
  poll.current = null;
  io.to(pollId).emit("poll:results", { question, options, results });
}

server.listen(PORT, () => {
  console.log("Server listening on port", PORT);
});
