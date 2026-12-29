const mongoose = require('mongoose');
const Audit = mongoose.model(
  'Audit',
  new mongoose.Schema({
    actorId: mongoose.Schema.Types.ObjectId,
    actor: String,
    action: String,
    target: String,
    targetId: mongoose.Schema.Types.ObjectId,
    reason: String,
    createdAt: { type: Date, default: Date.now, index: true },
  }),
);
async function record(session, user, action, target, targetId, reason) {
  await new Audit({
    actorId: user._id,
    actor: user.username,
    action,
    target,
    targetId,
    reason,
  }).save({ session });
}
module.exports = { Audit, record };
