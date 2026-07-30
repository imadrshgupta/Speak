import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.routes";
import speakingRoutes from "./routes/speaking.routes";
import aiRoutes from "./routes/ai.routes";
import { errorMiddleware } from "./middleware/error.middleware";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/speaking", speakingRoutes);
app.use("/api/v1/ai", aiRoutes);

app.use(errorMiddleware);

app.get("/", (_, res) => {
  res.send("SpeakAI API Running");
});

export default app;
