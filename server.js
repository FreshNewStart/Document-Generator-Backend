import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import quotesRouter from "./routes/quotes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4321;

// Middleware
app.use(cors()); // later restrict origin
app.use(express.json());

// Routes
app.use("/api/quotes", quotesRouter);

// Health check
app.get("/", (req, res) => {
  res.send("Quote API is running");
});

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Atlas connected");
    app.listen(PORT, () =>
      console.log(`Server running on http://localhost:${PORT}`)
    );
  })
  .catch(err => {
    console.error("MongoDB connection failed:", err);
  });
