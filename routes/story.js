import express from "express";
import fs from "fs";
import path from "path";
import fetch from "node-fetch";
import { generateImage } from "../services/seedream.js";

const router = express.Router();

router.post("/story", async (req, res) => {
  try {
    const { child_name, avatar_prompt, avatar_path } = req.body;

    if (!child_name || !avatar_prompt || !avatar_path) {
      return res.status(400).json({
        error: "Missing child_name, avatar_prompt, or avatar_path",
      });
    }

    // Load story template
    const storyTemplate = JSON.parse(
      fs.readFileSync("templates/story1.json", "utf8")
    );

    // Load avatar as base64
    const avatarBuffer = fs.readFileSync(avatar_path);
    const avatarBase64 = `data:image/jpeg;base64,${avatarBuffer.toString("base64")}`;

    const generatedPages = [];

    for (let i = 0; i < storyTemplate.pages.length; i++) {
      const page = storyTemplate.pages[i];

      // Build story text
      const storyText = page.story_text
        .replace(/{{child_name}}/g, child_name)
        .replace(/{{avatar_prompt}}/g, avatar_prompt);

      // Build final prompt
      const finalPrompt = `
        ${page.image_prompt}
        Children's storybook watercolor illustration.
        Keep facial features consistent with the avatar.
      `;

      console.log(`📄 Generating page ${i + 1}/${storyTemplate.pages.length}`);

      // Run SeeDream — result is ARRAY with a URL
      const output = await generateImage(finalPrompt, avatarBase64);

      const imageUrl = output[0];
      if (!imageUrl) throw new Error("No image returned from model");

      // Download the image and save it locally
      const response = await fetch(imageUrl);
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const fileName = `generated/story_${Date.now()}_${i}.jpg`;
      fs.writeFileSync(fileName, buffer);

      generatedPages.push({
        page_number: i + 1,
        text: storyText,
        image: `http://localhost:3001/${fileName}`,
      });
    }

    res.json({
      title: storyTemplate.title,
      pages: generatedPages,
    });
  } catch (error) {
    console.error("❌ Story generation failed:", error);
    res.status(500).json({ error: "Story generation failed", details: error.message });
  }
});

export default router;
