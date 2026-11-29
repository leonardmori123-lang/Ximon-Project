const express = require('express');
const { ROLES, requireLogin, requireRole } = require('../auth');
const { parseId } = require('../services/errors');
const { listItems, createItem, updateItem } = require('../services/items');
const { adjustStock } = require('../services/adjustments');
const { getItemHistory } = require('../services/stockHistory');

const router = express.Router();
const EDITORS = [ROLES.OWNER, ROLES.CUSTODIAN];
const HISTORY_VIEWERS = [ROLES.OWNER, ROLES.CUSTODIAN, ROLES.PURCHASER];

// Everyone logged in can read the list. Editors also see inactive items with ?all=1.
router.get('/', requireLogin, (req, res) => {
  const includeInactive = req.query.all === '1' && EDITORS.includes(req.session.user.role);
  res.json(listItems({ includeInactive }));
});

router.post('/', requireRole(...EDITORS), (req, res) => {
  res.status(201).json(createItem(req.body));
});

router.put('/:id', requireRole(...EDITORS), (req, res) => {
  res.json(updateItem(parseId(req.params.id), req.body));
});

// The stock log of one item, newest first, with On hand after each row. Read-only.
router.get('/:id/history', requireRole(...HISTORY_VIEWERS), (req, res) => {
  res.json(getItemHistory(parseId(req.params.id)));
});

// The custodian fixes a wrong count. Body: { counted, reason }.
router.post('/:id/adjust', requireRole(ROLES.CUSTODIAN), (req, res) => {
  const body = req.body || {};
  const itemId = parseId(req.params.id);
  res.json(adjustStock({ itemId: itemId, counted: body.counted, reason: body.reason, userId: req.session.user.id }));
});

module.exports = router;