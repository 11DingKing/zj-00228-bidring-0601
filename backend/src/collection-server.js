const express = require("express");
const cors = require("cors");
const collectionRoutes = require("./routes/collection");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use("/api", collectionRoutes);

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "collection-service",
    message: "数据归集服务运行正常",
  });
});

app.listen(PORT, () => {
  console.log(`📦 数据归集服务已启动: http://localhost:${PORT}`);
  console.log(`📋 API 前缀: http://localhost:${PORT}/api`);
  console.log(`💚 健康检查: http://localhost:${PORT}/health`);
});

module.exports = app;
