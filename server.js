import dotenv from "dotenv";
dotenv.config();
import express from "express";
import avatarRoute from "./routes/avatar.js";
import storyRoute from "./routes/story.js";
import cors from "cors";

const app = express();

// Enable CORS for all routes
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json());

// 🔥 Allow public access to uploaded files
app.use("/uploads", express.static("uploads"));
app.use("/generated", express.static("generated"));

// 🔥 Serve the HTML file
app.use("/public", express.static("public"));

app.use("/api", avatarRoute);
app.use("/api", storyRoute);

app.listen(3001, () => {
  console.log("🚀 Server running on http://localhost:3001");
  console.log("📄 Open http://localhost:3001/public/index.html");
});