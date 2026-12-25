import { useEffect, useState } from 'react';

// Uses VITE_API_URL in production, falls back to localhost for local testing
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function App() {
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('Connecting...');

  useEffect(() => {
    fetch(`${API_BASE}/api/todos`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch');
        return res.json();
      })
      .then((data) => {
        setTodos(data);
        setStatus(`Connected to ${API_BASE}`);
      })
      .catch(() => {
        setStatus(`Error connecting to ${API_BASE}`);
      });
  }, []);

  const addTodo = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;

    const res = await fetch(`${API_BASE}/api/todos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    if (res.ok) {
      const created = await res.json();
      setTodos((prev) => [...prev, created]);
      setText('');
    }
  };

  const toggleTodo = async (id) => {
    const res = await fetch(`${API_BASE}/api/todos/${id}`, {
      method: 'PATCH'
    });
    if (res.ok) {
      const updated = await res.json();
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
    }
  };

  const deleteTodo = async (id) => {
    const res = await fetch(`${API_BASE}/api/todos/${id}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      setTodos((prev) => prev.filter((t) => t.id !== id));
    }
  };

  return (
    <div style={{ maxWidth: 460, margin: '40px auto', fontFamily: 'system-ui, sans-serif', padding: '0 16px' }}>
      <h2>Todo Test App</h2>
      <p style={{ fontSize: 13, color: status.startsWith('Error') ? 'crimson' : 'green' }}>
        {status}
      </p>

      <form onSubmit={addTodo} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a task..."
          style={{ flex: 1, padding: '8px 10px' }}
        />
        <button type="submit" style={{ padding: '8px 14px' }}>Add</button>
      </form>

      <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {todos.map((todo) => (
          <li
            key={todo.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '8px 10px',
              border: '1px solid #ddd',
              borderRadius: 6
            }}
          >
            <span
              onClick={() => toggleTodo(todo.id)}
              style={{
                cursor: 'pointer',
                textDecoration: todo.completed ? 'line-through' : 'none',
                color: todo.completed ? '#888' : '#111'
              }}
            >
              {todo.text}
            </span>
            <button onClick={() => deleteTodo(todo.id)} style={{ fontSize: 12 }}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}