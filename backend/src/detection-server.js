const express = require("express");
const cors = require("cors");
const detectionRoutes = require("./routes/detection");
const collectionRoutes = require("./routes/collection");

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

app.use("/api", detectionRoutes);
app.use("/api", collectionRoutes);

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "detection-service",
    message: "围标识别打分服务运行正常",
  });
});

app.listen(PORT, () => {
  console.log(`🔍 识别打分服务已启动: http://localhost:${PORT}`);
  console.log(`📋 API 前缀: http://localhost:${PORT}/api`);
  console.log(`💚 健康检查: http://localhost:${PORT}/health`);
});

module.exports = app;
