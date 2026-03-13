const router = require('express').Router();
const Savings = require('../models/Savings');

router.get('/', async (req, res) => {
  try {
    let g = await Savings.findOne();
    if (!g) g = await Savings.create({ name: 'Goa Trip 🏖️', target: 5000, saved: 0 });
    res.json(g);
  } catch (err) { res.status(500).json({ error: err.message }); }
});
router.put('/', async (req, res) => {
  try {
    let g = await Savings.findOne() || new Savings(req.body);
    Object.assign(g, req.body);
    res.json(await g.save());
  } catch (err) { res.status(400).json({ error: err.message }); }
});
module.exports = router;