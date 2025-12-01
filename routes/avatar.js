import express from "express";
import multer from "multer";
import fs from "fs";
import { generateImage } from "../services/seedream.js";

const router = express.Router();
const upload = multer({ dest: "uploads/" });

router.post("/avatar", upload.single("photo"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded." });
    }

    const imagePath = req.file.path;

    // The avatar prompt
    const prompt =
      "children's book style cartoon avatar of this child, pastel soft style";

    console.log("🎨 Generating avatar…");

    // Call the SeeDream service
    const output = await generateImage(prompt, imagePath);

    if (!output || !output[0]) {
      throw new Error("No output from image generation");
    }

    console.log("✅ Avatar generated:", output[0]);

    // Download the avatar image
    const avatarUrl = output[0];
    const response = await fetch(avatarUrl);
    const buffer = Buffer.from(await response.arrayBuffer());

    // Make sure /generated folder exists
    if (!fs.existsSync("generated")) {
      fs.mkdirSync("generated", { recursive: true });
    }

    // Save locally
    const localPath = `generated/avatar_${Date.now()}.jpg`;
    fs.writeFileSync(localPath, buffer);

    console.log("💾 Avatar saved locally:", localPath);

    const localUrl = `http://localhost:3001/${localPath}`;

    // Return full avatar data
    return res.json({
      success: true,
      avatar_url: localUrl,
      avatar_path: localPath,   // ✔ REQUIRED FOR STORY GENERATION
      avatar_prompt: prompt
    });

  } catch (err) {
    console.error("❌ Avatar generation error:", err);
    return res.status(500).json({
      error: "Avatar generation failed",
      details: err.message
    });
  }
});

export default router;
