import Replicate from "replicate";
import fs from "fs";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Debug: Check if API key is loaded
if (!process.env.REPLICATE_API_KEY) {
  console.error("❌ REPLICATE_API_KEY not found in environment variables!");
  throw new Error("Missing REPLICATE_API_KEY");
}

const apiKeyPrefix = process.env.REPLICATE_API_KEY.substring(0, 5);
console.log(`🔐 API Key loaded: ${apiKeyPrefix}...`);

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_KEY,
});

// 👇 NEW: Supports base64 OR file path safely
function getBase64FromInput(input) {
  // (1) Base64 data URI (from avatar generator)
  if (typeof input === "string" && input.startsWith("data:image")) {
    console.log("📦 Avatar already in base64 format.");
    return input.split(",")[1];
  }

  // (2) Local file path
  if (fs.existsSync(input)) {
    console.log("📂 Reading avatar from local file:", input);
    const buffer = fs.readFileSync(input);
    return buffer.toString("base64");
  }

  throw new Error("Invalid image input: neither base64 nor file path");
}

export async function generateImage(prompt, imageInput = null) {
  const maxRetries = 3;
  let lastError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`📝 Prompt: ${prompt}`);

      // Create input object for Replicate
      const input = {
        prompt,
        num_outputs: 1,
        aspect_ratio: "1:1",
        output_format: "png",
      };

      // If avatar image provided → convert safely
      if (imageInput) {
        console.log("🖼 Handling avatar image...");
        const base64 = getBase64FromInput(imageInput);
        input.image = `data:image/jpeg;base64,${base64}`;
        console.log("✅ Avatar image processed successfully.");
      }

      console.log(`🚀 Running SeeDream-4... (attempt ${attempt}/${maxRetries})`);

      const output = await replicate.run("bytedance/seedream-4", {
        input,
      });

      console.log("✅ Generation complete:", output);
      return output;

    } catch (error) {
      lastError = error;
      console.error(`❌ SeeDream error (attempt ${attempt}):`, error.message);

      // Rate limit retry
      if (error.response?.status === 429 && attempt < maxRetries) {
        const retryAfter = error.response.headers.get("retry-after") || 2;
        const waitTime = Math.max(parseInt(retryAfter), 2) * 1000;
        console.log(`⏳ Waiting ${waitTime / 1000}s before retry...`);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
        continue;
      }

      if (attempt === maxRetries) throw error;
    }
  }

  throw lastError;
}
