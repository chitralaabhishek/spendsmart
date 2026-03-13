const router = require('express').Router();
const Budget = require('../models/Budget');

router.get('/', async (req, res) => {
  try {
    let b = await Budget.findOne();
    if (!b) b = await Budget.create({ amount: 8000 });
    res.json(b);
  } catch (err) { res.status(500).json({ error: err.message }); }
});
router.put('/', async (req, res) => {
  try {
    let b = await Budget.findOne() || new Budget();
    b.amount = req.body.amount;
    res.json(await b.save());
  } catch (err) { res.status(400).json({ error: err.message }); }
});
module.exports = router;