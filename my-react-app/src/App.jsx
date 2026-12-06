import { useState, useEffect } from "react";
import "./App.css";
import {
  getHabits,
  createHabit,
  updateHabit,
  deleteHabit,
  completeHabit,
  getCompletions,
} from "./api";

function App() {
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [habitName, setHabitName] = useState("");
const [description, setDescription] = useState("");
const [frequency, setFrequency] = useState("daily");
const [saving, setSaving] = useState(false);

const [editingHabitId, setEditingHabitId] = useState(null);
const [editName, setEditName] = useState("");
const [editDescription, setEditDescription] = useState("");
const [editFrequency, setEditFrequency] = useState("daily");
const [updating, setUpdating] = useState(false);

const [completedHabits, setCompletedHabits] = useState([]);
const [completingHabitId, setCompletingHabitId] = useState(null);

const [habitHistory, setHabitHistory] = useState({});

  useEffect(() => {
  async function loadHabits() {
    try {
      const data = await getHabits();
      setHabits(data);

      const today = new Date().toDateString();

      const completionResults = await Promise.all(
        data.map(async (habit) => {
          const completions = await getCompletions(habit.id);

          const completedToday = completions.some((completion) => {
            const completionDate = new Date(completion.completedAt);

            return completionDate.toDateString() === today;
          });

          return {
            habitId: habit.id,
            completions: completions,
            completedToday: completedToday,
          };
        })
      );

      const completedIds = completionResults
        .filter((result) => result.completedToday)
        .map((result) => result.habitId);

      setCompletedHabits(completedIds);

      const historyData = {};

      completionResults.forEach((result) => {
        historyData[result.habitId] = result.completions;
      });

      setHabitHistory(historyData);

    } catch (err) {
      setError(
        "Unable to load habits and completion records. Please check your backend server."
      );
    } finally {
      setLoading(false);
    }
  }

  loadHabits();
}, []);

  async function handleAddHabit(event) {
  event.preventDefault();

  if (!habitName.trim()) {
    setError("Please enter a habit name.");
    return;
  }

  try {
    setSaving(true);
    setError("");

    await createHabit({
      name: habitName,
      description: description,
      frequency: frequency,
    });

    const updatedHabits = await getHabits();
    setHabits(updatedHabits);

    setHabitName("");
    setDescription("");
    setFrequency("daily");
  } catch (err) {
    setError("Unable to add habit. Please try again.");
  } finally {
    setSaving(false);
  }
}
function handleEditHabit(habit) {
  setEditingHabitId(habit.id);
  setEditName(habit.name);
  setEditDescription(habit.description || "");
  setEditFrequency(habit.frequency);
}
async function handleUpdateHabit(event) {
  event.preventDefault();

  if (!editName.trim()) {
    setError("Please enter a habit name.");
    return;
  }

  try {
    setUpdating(true);
    setError("");

    await updateHabit(editingHabitId, {
      name: editName,
      description: editDescription,
      frequency: editFrequency,
    });

    const updatedHabits = await getHabits();
    setHabits(updatedHabits);

    setEditingHabitId(null);
    setEditName("");
    setEditDescription("");
    setEditFrequency("daily");
  } catch (err) {
    setError("Unable to update habit. Please try again.");
  } finally {
    setUpdating(false);
  }
}
async function handleDeleteHabit(id) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this habit?"
  );

  if (!confirmed) {
    return;
  }

  try {
    setError("");

    await deleteHabit(id);

    const updatedHabits = await getHabits();
    setHabits(updatedHabits);
    setCompletedHabits((previous) =>
  previous.filter((habitId) => habitId !== id)
);

setHabitHistory((previous) => {
  const updatedHistory = { ...previous };
  delete updatedHistory[id];
  return updatedHistory;
});
  } catch (err) {
    setError("Unable to delete habit. Please try again.");
  }
}
async function handleCompleteHabit(id) {
  try {
    setCompletingHabitId(id);
    setError("");

    await completeHabit(id);

    const completions = await getCompletions(id);
    setHabitHistory((previous) => ({
  ...previous,
  [id]: completions,
}));

    const completedToday = completions.some((completion) => {
      const completionDate = new Date(completion.completedAt);
      const today = new Date();

      return completionDate.toDateString() === today.toDateString();
    });

    if (completedToday) {
      setCompletedHabits((previous) =>
        previous.includes(id) ? previous : [...previous, id]
      );
    }
  } catch (err) {
    setError("Unable to mark habit as completed. Please try again.");
  } finally {
    setCompletingHabitId(null);
  }
}
const totalHabits = habits.length;

const completedCount = completedHabits.length;

const remainingCount = totalHabits - completedCount;

const completionPercentage =
  totalHabits === 0
    ? 0
    : Math.round((completedCount / totalHabits) * 100);

  return (
    <div className="app-container">
      <aside className="sidebar">
        <h2 className="logo">HabitTrack</h2>

        <nav>
          <a href="#" className="active">Dashboard</a>
          <a href="#">My Habits</a>
          <a href="#">Progress</a>
          <a href="#">Settings</a>
        </nav>
      </aside>

      <main className="main-content">
        <header className="dashboard-header">
          <div>
            <h1>My Dashboard</h1>
            <p>Welcome back! Let's build better habits.</p>
          </div>
        </header>

        <section className="progress-section">
          <h2>Today's Progress</h2>
          {/* Daily Progress Summary */}
<div className="progress-summary">
  <div className="progress-card">
    <h3>Total Habits</h3>
    <p>{totalHabits}</p>
  </div>

  <div className="progress-card">
    <h3>Completed Today</h3>
    <p>{completedCount}</p>
  </div>

  <div className="progress-card">
    <h3>Remaining</h3>
    <p>{remainingCount}</p>
  </div>

  <div className="progress-card">
    <h3>Daily Progress</h3>
    <p>{completionPercentage}%</p>
  </div>
</div>
<div className="daily-progress">
  <div className="progress-heading">
    <h3>Today's Completion</h3>
    <span>{completionPercentage}%</span>
  </div>

  <div className="progress-track">
    <div
      className="progress-fill"
      style={{ width: `${completionPercentage}%` }}
    ></div>
  </div>
</div>
          <p>You have {habits.length} habits in your tracker.</p>
        </section>

        <section className="habits-section">
          <h2>My Habits</h2>
          <form onSubmit={handleAddHabit} className="habit-form">
            <input
  type="text"
  placeholder="Enter habit name"
  value={habitName}
  onChange={(event) => setHabitName(event.target.value)}
/>
<input
  type="text"
  placeholder="Enter habit description"
  value={description}
  onChange={(event) => setDescription(event.target.value)}
/>

  <select
    value={frequency}
    onChange={(event) => setFrequency(event.target.value)}
  >
    <option value="daily">Daily</option>
    <option value="weekly">Weekly</option>
    <option value="monthly">Monthly</option>
  </select>

  <button type="submit" disabled={saving}>
    {saving ? "Saving..." : "Add Habit"}
  </button>
</form>

{editingHabitId !== null && (
  <form onSubmit={handleUpdateHabit} className="habit-form">
    <h3>Edit Habit</h3>

    <input
      type="text"
      placeholder="Habit name"
      value={editName}
      onChange={(event) => setEditName(event.target.value)}
    />

    <input
      type="text"
      placeholder="Habit description"
      value={editDescription}
      onChange={(event) => setEditDescription(event.target.value)}
    />

    <select
      value={editFrequency}
      onChange={(event) => setEditFrequency(event.target.value)}
    >
      <option value="daily">Daily</option>
      <option value="weekly">Weekly</option>
      <option value="monthly">Monthly</option>
    </select>

    <button type="submit" disabled={updating}>
      {updating ? "Updating..." : "Save Changes"}
    </button>

    <button
      type="button"
      onClick={() => setEditingHabitId(null)}
    >
      Cancel
    </button>
  </form>
)}

         {!loading && !error && habits.map((habit) => (
  <div key={habit.id} className="habit-item">
    <h3>{habit.name}</h3>

    <p>{habit.description || "No description provided."}</p>

    <span>Frequency: {habit.frequency}</span>

    {/* Habit Completion History */}
<div className="habit-history">
  <h4>Completion History</h4>

  {habitHistory[habit.id] && habitHistory[habit.id].length > 0 ? (
    <ul>
      {habitHistory[habit.id].map((completion) => (
        <li key={completion.id}>
          {new Date(completion.completedAt).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </li>
      ))}
    </ul>
  ) : (
    <p>No completion records yet.</p>
  )}
</div>

      <div className="habit-actions">
  <button onClick={() => handleEditHabit(habit)}>
    Edit
  </button>

  <button
    className="delete-button"
    onClick={() => handleDeleteHabit(habit.id)}
  >
    Delete
  </button>

  <button
    className="complete-button"
    onClick={() => handleCompleteHabit(habit.id)}
    disabled={
      completedHabits.includes(habit.id) ||
      completingHabitId === habit.id
    }
  >
    {completedHabits.includes(habit.id)
      ? "Completed"
      : completingHabitId === habit.id
      ? "Saving..."
      : "Mark as Completed"}
  </button>
</div>
  </div>
))}
        </section>
      </main>
    </div>
  );
}

export default App;
