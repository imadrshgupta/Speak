import express from "express";
import cors from "cors";
import path from "path";

import authRoutes from "./routes/auth.routes";
import speakingRoutes from "./routes/speaking.routes";
import aiRoutes from "./routes/ai.routes";
import { errorMiddleware } from "./middleware/error.middleware";

const app = express();

app.use(cors());
app.use(express.json());

// Serve locally uploaded files (e.g. profile photos) from <cwd>/uploads.
// nosniff prevents the browser from sniffing uploaded content into HTML.
app.use(
  "/uploads",
  express.static(path.join(process.cwd(), "uploads"), {
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  })
);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/speaking", speakingRoutes);
app.use("/api/v1/ai", aiRoutes);

app.use(errorMiddleware);

app.get("/", (_, res) => {
  res.send("SpeakAI API Running");
});

export default app;
