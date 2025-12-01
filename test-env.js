import dotenv from "dotenv";
dotenv.config();

console.log("KEY:", `"${process.env.REPLICATE_API_KEY}"`);
