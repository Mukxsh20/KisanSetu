// Treat user-provided crop and district names as literal text.
module.exports = (value, exact = false) => {
  const text = value.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(exact ? '^' + text + '$' : text, 'i');
};
