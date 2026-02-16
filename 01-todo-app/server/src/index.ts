import express from "express";
import cors from "cors";
import logger from "./logger";
import todoRoutes from "./routes/todo";
import dotenv from "dotenv";
dotenv.config();
const app = express();
const PORT = process.env.PORT || 3001;
app.use(cors());
app.use(express.json({limit: "1mb"}))
app.use("/api/todos", todoRoutes);
app.listen(PORT, () => {
    logger.info({port: PORT}, "Server started");
})
