// Low-stock alert. Tells the owner and every purchaser when an item's Available drops to its reorder point.
//
//   const checkLow = watchLowStock(itemId);   // just before the change
//   db.run('UPDATE Item SET ...');            // a change that can lower Available
//   checkLow();                               // sends the alert only if the item just became Low
//
// It alerts once per drop: only when the item was not Low before the change and is Low after it.
// An item that is already Low is not announced again by every later approval. When stock is
// brought back above the reorder point and then drops again, it alerts again.
// Low means the same thing as the Low badge on the Item list (isLowStock in stockRules.js).
//
// Only two actions can lower Available, so only they call this: approving an RF (reservation.js) and the
// custodian's count adjustment (adjustments.js). Receiving, cancelling and issuing never lower it
// (issuing takes the same units off On hand and Reserved).
//
// Call it inside the same db.transaction() as the change, so an alert is never saved for something
// that was undone.
const db = require('../db');
const { isLowStock } = require('./stockRules');
const { notifyRole } = require('./notifications');

function readItem(itemId) {
  return db.get('SELECT Code, OnHand, Reserved, ReorderPoint, IsActive FROM Item WHERE ItemId = @itemId', { itemId });
}

// Returns a function to call after the change. That function returns true when it sent the alert.
function watchLowStock(itemId) {
  const before = readItem(itemId);
  const wasLow = before ? isLowStock(before) : false;

  return function checkLow() {
    const after = readItem(itemId);
    if (wasLow || !after || !isLowStock(after)) return false;

    const available = Math.round((after.OnHand - after.Reserved) * 100) / 100;
    const message = `${after.Code} is low: Available is ${available}, at or below its reorder point of ${after.ReorderPoint}.`;
    notifyRole('owner', message, '/items.html');
    notifyRole('purchaser', message, '/items.html');
    return true;
  };
}

module.exports = { watchLowStock };