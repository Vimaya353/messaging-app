import "dotenv/config";
import { app } from "./app.js";

if (!process.env.JWT_SECRET || !process.env.DATABASE_URL) {
  console.error("Missing JWT_SECRET or DATABASE_URL. Check your .env file.");
  process.exit(1);
}

const PORT = process.env.PORT || 3000;

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`Server running on http://localhost:${PORT}`);
});