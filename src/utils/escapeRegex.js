// Escapes user input before putting it in a RegExp, so characters like
// ".*" are matched literally and can't be used for ReDoS.
module.exports = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
