require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");

const app = express();

app.use(helmet({
  contentSecurityPolicy: false
}));

app.use(cors());
app.use(express.json());

app.use(express.static(__dirname));

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "JickPay API is running",
    status: "online"
  });
});

app.get("/api", (req, res) => {
  res.json({
    success: true,
    app: "JickPay",
    message: "Welcome to JickPay API"
  });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`JickPay server running on port ${PORT}`);
});
