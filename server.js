const path = require("path");
const express = require("express");

const sportmonksHandler = require("./api/sportmonks");
const footballNewsHandler = require("./api/football-news");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

app.use(express.json());

app.all("/api/sportmonks", (req, res, next) => {
  Promise.resolve(sportmonksHandler(req, res)).catch(next);
});

app.all("/api/football-news", (req, res, next) => {
  Promise.resolve(footballNewsHandler(req, res)).catch(next);
});

app.use(express.static(__dirname, {
  index: "index.html",
  dotfiles: "deny"
}));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`MatchDay server running at http://${HOST}:${PORT}`);
});
