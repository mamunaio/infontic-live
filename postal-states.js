// USPS Publication 28, Appendix B. Includes military and territory codes.
const isPostalState = (() => {
  const codes = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI AA AE AP FM MH PW'.split(' '));
  return value => /^[a-z]{2}$/i.test(value) && codes.has(value.toUpperCase());
})();
