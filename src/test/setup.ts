import "@testing-library/jest-dom/vitest";
import { config } from "dotenv";

// Load local env so integration tests can read Supabase keys.
config({ path: ".env.local" });
