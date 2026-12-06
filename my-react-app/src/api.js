const API_URL = "http://localhost:3000/api";

// Retrieve all habits
export async function getHabits() {
  const response = await fetch(`${API_URL}/habits`);

  if (!response.ok) {
    throw new Error("Failed to retrieve habits");
  }

  return response.json();
}

// Create a new habit
export async function createHabit(habitData) {
  const response = await fetch(`${API_URL}/habits`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(habitData),
  });

  if (!response.ok) {
    throw new Error("Failed to create habit");
  }

  return response.json();
}

// Update an existing habit
export async function updateHabit(id, habitData) {
  const response = await fetch(`${API_URL}/habits/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(habitData),
  });

  if (!response.ok) {
    throw new Error("Failed to update habit");
  }

  return response.json();
}

// Delete a habit
export async function deleteHabit(id) {
  const response = await fetch(`${API_URL}/habits/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Failed to delete habit");
  }

  return response.json();
}

// Mark a habit as completed
export async function completeHabit(id) {
  const response = await fetch(`${API_URL}/habits/${id}/complete`, {
    method: "POST",
  });

  if (!response.ok) {
    throw new Error("Failed to complete habit");
  }

  return response.json();
}

// Retrieve habit completion history
export async function getCompletions(id) {
  const response = await fetch(`${API_URL}/habits/${id}/completions`);

  if (!response.ok) {
    throw new Error("Failed to retrieve completion history");
  }

  return response.json();
}