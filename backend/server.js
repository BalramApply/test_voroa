require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('Missing MONGODB_URI environment variable');
  process.exit(1);
}

app.use(cors({
  origin: process.env.CORS_ORIGIN
}));
app.use(express.json());

// Schema & Model
const todoSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    completed: { type: Boolean, default: false }
  },
  { timestamps: true }
);

// Normalize _id -> id so the existing React frontend works without changes
todoSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
  }
});

const Todo = mongoose.model('Todo', todoSchema);

// Health check (includes DB connection state)
app.get('/api/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'ok' : 'degraded',
    dbConnected,
    uptime: process.uptime()
  });
});

// Seed initial sample todos only when collection is empty
async function seedIfEmpty() {
  const count = await Todo.countDocuments();
  if (count === 0) {
    await Todo.insertMany([
      { text: 'Deploy backend on Voroa', completed: true },
      { text: 'Connect MongoDB persistence', completed: false }
    ]);
  }
}

// Get all todos
app.get('/api/todos', async (req, res) => {
  try {
    const todos = await Todo.find().sort({ createdAt: 1 });
    res.json(todos);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load todos' });
  }
});

// Create a todo
app.post('/api/todos', async (req, res) => {
  try {
    const text = req.body?.text?.trim();
    if (!text) {
      return res.status(400).json({ error: 'Todo text is required' });
    }
    const created = await Todo.create({ text, completed: false });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create todo' });
  }
});

// Toggle completed status
app.patch('/api/todos/:id', async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);
    if (!todo) return res.status(404).json({ error: 'Todo not found' });

    todo.completed = !todo.completed;
    await todo.save();
    res.json(todo);
  } catch (err) {
    res.status(400).json({ error: 'Invalid todo ID' });
  }
});

// Delete a todo
app.delete('/api/todos/:id', async (req, res) => {
  try {
    const deleted = await Todo.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Todo not found' });
    res.status(204).send();
  } catch (err) {
    res.status(400).json({ error: 'Invalid todo ID' });
  }
});

mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    await seedIfEmpty();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Backend running on http://0.0.0.0:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });