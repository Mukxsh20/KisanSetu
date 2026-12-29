// Cross-collection claims guard concurrent signups without moving legacy profiles.
const mongoose = require('mongoose');
const Identity = mongoose.model(
  'Identity',
  new mongoose.Schema({
    _id: mongoose.Schema.Types.ObjectId,
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
  }),
);
async function saveAccount(account) {
  return Identity.db.transaction(async (session) => {
    await Identity.updateOne(
      { _id: account._id },
      { $set: { username: account.username, phone: account.phone } },
      { session, upsert: true, runValidators: true },
    );
    await account.save({ session });
    return account;
  });
}
module.exports = { saveAccount, Identity };
