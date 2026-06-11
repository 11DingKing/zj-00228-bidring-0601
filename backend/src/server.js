const express = require("express");
const cors = require("cors");
const apiRoutes = require("./routes/api");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use("/api", apiRoutes);

app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "围标串标检测系统后端服务运行正常" });
});

app.listen(PORT, () => {
  console.log(`🚀 后端服务已启动: http://localhost:${PORT}`);
  console.log(`📋 API 文档: http://localhost:${PORT}/api`);
});

module.exports = app;
