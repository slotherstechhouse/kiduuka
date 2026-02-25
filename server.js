const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));

// Database
const db = new sqlite3.Database("./kiduuka.db", (err) => {
  if (err) {
    console.error("Database error:", err.message);
  } else {
    console.log("Connected to SQLite database.");
  }
});

// Create tables
db.run(`
CREATE TABLE IF NOT EXISTS shops (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shopName TEXT,
  ownerName TEXT,
  email TEXT UNIQUE,
  password TEXT,
  location TEXT
)
`);

db.run(`
CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shopId INTEGER,
  itemName TEXT,
  price REAL,
  description TEXT,
  image TEXT,
  FOREIGN KEY(shopId) REFERENCES shops(id)
)
`);

// Home route
app.get("/", (req, res) => {
  res.send("Kiduuka server running. Open /signup.html");
});


// ================= SIGNUP =================
app.post("/signup", (req, res) => {
  const { shopName, ownerName, email, password, location } = req.body;

  const sql = `
    INSERT INTO shops (shopName, ownerName, email, password, location)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.run(sql, [shopName, ownerName, email, password, location], function (err) {
    if (err) {
      return res.status(400).json({ message: "Email already exists" });
    }

    res.json({
      message: "Signup successful",
      shopId: this.lastID
    });
  });
});


// ================= LOGIN =================
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  const sql = `SELECT * FROM shops WHERE email = ? AND password = ?`;

  db.get(sql, [email, password], (err, row) => {
    if (err) return res.status(500).json({ message: "Server error" });

    if (!row) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    res.json({
      message: "Login successful",
      shop: row
    });
  });
});


// ================= ADD ITEM =================
app.post("/add-item", (req, res) => {
  const { shopId, itemName, price, description, image } = req.body;

  const sql = `
    INSERT INTO items (shopId, itemName, price, description, image)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.run(sql, [shopId, itemName, price, description, image], function (err) {
    if (err) {
      return res.status(500).json({ message: "Failed to add item" });
    }

    res.json({
      message: "Item added successfully",
      itemId: this.lastID
    });
  });
});


// ================= GET SHOP PROFILE =================
app.get("/shop/:id", (req, res) => {
  const shopId = req.params.id;

  db.get("SELECT * FROM shops WHERE id = ?", [shopId], (err, shop) => {
    if (err || !shop) return res.status(404).json({ message: "Shop not found" });

    db.all("SELECT * FROM items WHERE shopId = ?", [shopId], (err, items) => {
      if (err) return res.status(500).json({ message: "Error loading items" });

      res.json({ shop, items });
    });
  });
});


// ================= GET ALL ITEMS =================
app.get("/items", (req, res) => {
  db.all("SELECT * FROM items", [], (err, rows) => {
    if (err) return res.status(500).json({ message: "Error fetching items" });
    res.json(rows);
  });
});


// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});