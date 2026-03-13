const express  = require("express");
const mongoose = require("mongoose");
const cors     = require("cors");
const crypto   = require("crypto");
require("dotenv").config();

const app = express();

app.use(cors({
  origin: ["http://localhost:5173", "http://localhost:3000", /\.netlify\.app$/, /\.onrender\.com$/],
  methods: ["GET","POST","PUT","DELETE","OPTIONS"],
  allowedHeaders: ["Content-Type","Authorization"]
}));
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.error("❌ MongoDB error:", err));

// ══════════════════════════════════════════════════════════
//  SCHEMAS  — all data is per-user via userId
// ══════════════════════════════════════════════════════════

const UserSchema = new mongoose.Schema({
  email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
  name:      { type: String, default: "" },
  token:     { type: String },   // simple session token
  createdAt: { type: Date, default: Date.now }
});

const ExpenseSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  amount:   { type: Number, required: true },
  category: { type: String, required: true },
  mode:     { type: String, default: "UPI" },
  note:     { type: String, default: "" },
  date:     { type: String, required: true },
}, { timestamps: true });

const BudgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  amount: { type: Number, default: 5000 }
});

const SavingsSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  name:   { type: String, default: "My Savings Goal" },
  target: { type: Number, default: 3000 },
  saved:  { type: Number, default: 0 },
});

const User    = mongoose.model("User",    UserSchema);
const Expense = mongoose.model("Expense", ExpenseSchema);
const Budget  = mongoose.model("Budget",  BudgetSchema);
const Savings = mongoose.model("Savings", SavingsSchema);

// ══════════════════════════════════════════════════════════
//  AUTH MIDDLEWARE
// ══════════════════════════════════════════════════════════
const auth = async (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "No token provided" });
  const user = await User.findOne({ token });
  if (!user) return res.status(401).json({ error: "Invalid token. Please login again." });
  req.user = user;
  next();
};

// ══════════════════════════════════════════════════════════
//  AUTH ROUTES
// ══════════════════════════════════════════════════════════

// Register or Login with email only
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email || !email.includes("@")) return res.status(400).json({ error: "Valid email required" });

    let user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      // New user — register automatically
      user = await User.create({
        email: email.toLowerCase().trim(),
        name:  name || email.split("@")[0],
      });
    }

    // Generate fresh session token
    user.token = crypto.randomBytes(32).toString("hex");
    await user.save();

    res.json({
      token: user.token,
      user:  { id: user._id, email: user.email, name: user.name, createdAt: user.createdAt }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get current user info
app.get("/api/auth/me", auth, async (req, res) => {
  res.json({ id: req.user._id, email: req.user.email, name: req.user.name, createdAt: req.user.createdAt });
});

// Logout
app.post("/api/auth/logout", auth, async (req, res) => {
  req.user.token = null;
  await req.user.save();
  res.json({ message: "Logged out" });
});

// ══════════════════════════════════════════════════════════
//  EXPENSE ROUTES  (per user)
// ══════════════════════════════════════════════════════════
app.get("/api/expenses", auth, async (req, res) => {
  try { res.json(await Expense.find({ userId: req.user._id }).sort({ createdAt: -1 })); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/expenses", auth, async (req, res) => {
  try { res.status(201).json(await Expense.create({ ...req.body, userId: req.user._id })); }
  catch (err) { res.status(400).json({ error: err.message }); }
});

app.put("/api/expenses/:id", auth, async (req, res) => {
  try {
    const e = await Expense.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body, { new: true }
    );
    if (!e) return res.status(404).json({ error: "Not found" });
    res.json(e);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.delete("/api/expenses/:id", auth, async (req, res) => {
  try {
    await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ message: "Deleted" });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ══════════════════════════════════════════════════════════
//  BUDGET ROUTES  (per user)
// ══════════════════════════════════════════════════════════
app.get("/api/budget", auth, async (req, res) => {
  try {
    let b = await Budget.findOne({ userId: req.user._id });
    if (!b) b = await Budget.create({ userId: req.user._id, amount: 5000 });
    res.json(b);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/budget", auth, async (req, res) => {
  try {
    let b = await Budget.findOne({ userId: req.user._id });
    if (!b) b = await Budget.create({ userId: req.user._id, amount: req.body.amount });
    else { b.amount = req.body.amount; await b.save(); }
    res.json(b);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ══════════════════════════════════════════════════════════
//  SAVINGS ROUTES  (per user)
// ══════════════════════════════════════════════════════════
app.get("/api/savings", auth, async (req, res) => {
  try {
    let s = await Savings.findOne({ userId: req.user._id });
    if (!s) s = await Savings.create({ userId: req.user._id });
    res.json(s);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put("/api/savings", auth, async (req, res) => {
  try {
    let s = await Savings.findOne({ userId: req.user._id });
    if (!s) s = await Savings.create({ userId: req.user._id, ...req.body });
    else { Object.assign(s, req.body); await s.save(); }
    res.json(s);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/", (req, res) => res.json({ status: "SpendSmart API running ✅" }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});