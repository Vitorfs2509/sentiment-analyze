function normalizeBasic(s='') {
  return s.normalize('NFKC').trim();
}
module.exports = { normalizeBasic };
