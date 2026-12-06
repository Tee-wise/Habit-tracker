require("dotenv").config();

const express = require("express");
const cors = require("cors");
const prisma = require("./prisma");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const DEVELOPMENT_USER_ID = 1;

const app = express();

//middleware:allows express to read incoming JSON
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

 // AUTHENTICATION MIDDLEWARE
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];

  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Access denied. Please log in first."
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        message: "Invalid or expired authentication token."
      });
    }

    req.userId = decoded.userId;

    next();
  });
}

app.get("/", (req, res) => {
  res.send("Habit Tracker Backend is running!");
});

app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate email
    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        message: "Please provide a valid email address."
      });
    }

    // Validate password
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Hash the password before saving it
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create the user in the database
    const user = await prisma.user.create({
      data: {
        name: typeof name === "string" ? name.trim() : null,
        email: normalizedEmail,
        password: hashedPassword
      }
    });

    // Create an authentication token
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    // Return user details without the password
    res.status(201).json({
      message: "Registration successful!",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error("Registration error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    res.status(500).json({
      message: "Unable to register user."
    });
  }
});

 app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required."
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase()
      }
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful!",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Unable to log in."
    });
  }
});

app.get("/api/habits", authenticateToken, async (req, res) => {
  try {
    const habits = await prisma.habit.findMany({
      where: {
        userId: req.userId
      }
    });

    res.json(habits);

  } catch (error) {
    console.error("Error fetching habits:", error);

    res.status(500).json({
      message: "Failed to retrieve habits"
    });
  }
});

app.post("/api/habits", authenticateToken, async (req, res) => {
  try {
    const { name, description, frequency } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Habit name is required"
      });
    }

    const habit = await prisma.habit.create({
      data: {
        name: name.trim(),
        description,
        frequency: frequency || "daily",
        userId: req.userId
      }
    });

    res.status(201).json({
      message: "Habit created successfully",
      habit
    });

  } catch (error) {
    console.error("Error creating habit:", error);

    res.status(500).json({
      message: "Failed to create habit"
    });
  }
});

app.put("/api/habits/:id", authenticateToken, async (req, res) => {
  try {
    const habitId = Number(req.params.id);
    const { name, description, frequency } = req.body;

    if (!Number.isInteger(habitId) || habitId <= 0) {
      return res.status(400).json({
        message: "Invalid habit ID"
      });
    }

    if (name !== undefined &&
        (typeof name !== "string" || !name.trim())) {
      return res.status(400).json({
        message: "Habit name cannot be empty"
      });
    }

    const existingHabit = await prisma.habit.findFirst({
      where: {
        id: habitId,
        userId: req.userId
      }
    });

    if (!existingHabit) {
      return res.status(404).json({
        message: "Habit not found"
      });
    }

    const updatedHabit = await prisma.habit.update({
      where: {
        id: habitId
      },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(description !== undefined && { description }),
        ...(frequency !== undefined && { frequency })
      }
    });

    res.json({
      message: "Habit updated successfully",
      habit: updatedHabit
    });

  } catch (error) {
    console.error("Error updating habit:", error);

    res.status(500).json({
      message: "Failed to update habit"
    });
  }
});

app.delete("/api/habits/:id", async (req, res) => {
  try {
    const habitId = Number(req.params.id);

    if (!Number.isInteger(habitId) || habitId <= 0) {
      return res.status(400).json({
        message: "Invalid habit ID"
      });
    }

    const existingHabit = await prisma.habit.findFirst({
      where: {
        id: habitId,
        userId: DEVELOPMENT_USER_ID
      }
    });

    if (!existingHabit) {
      return res.status(404).json({
        message: "Habit not found"
      });
    }

    await prisma.habit.delete({
      where: {
        id: habitId
      }
    });

    res.json({
      message: "Habit deleted successfully"
    });

  } catch (error) {
    console.error("Error deleting habit:", error);

    res.status(500).json({
      message: "Failed to delete habit"
    });
  }
});

app.post("/api/habits/:id/complete", async (req, res) => {
  try {
    const habitId = Number(req.params.id);

    if (!Number.isInteger(habitId) || habitId <= 0) {
      return res.status(400).json({
        message: "Invalid habit ID"
      });
    }

    const habit = await prisma.habit.findFirst({
      where: {
        id: habitId,
        userId: DEVELOPMENT_USER_ID
      }
    });

    if (!habit) {
      return res.status(404).json({
        message: "Habit not found"
      });
    }

    const completion = await prisma.habitCompletion.create({
      data: {
        habitId: habitId
      }
    });

    res.status(201).json({
      message: "Habit marked as completed!",
      completion
    });

  } catch (error) {
    console.error("Error completing habit:", error);

    res.status(500).json({
      message: "Failed to complete habit"
    });
  }
});


app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});