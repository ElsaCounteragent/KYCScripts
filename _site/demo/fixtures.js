/* Synthetic demo data. All customers, hits and notes are fictional. */
window.FIXTURES = {
  sanctionsLow:
    'Screening hit review. Customer Test Personsson (900123). Match confidence LOW. ' +
    'Suspected Region: REGION C. ID place of birth listed as REGION C. ' +
    'Please request updated documents from the customer.',
  sanctionsHigh:
    'Screening hit review. Customer Test Personsson (900124). Match confidence HIGH. ' +
    'Suspected Region: REGION A. POR billing address confirms residence inside REGION A. ' +
    'Restricted jurisdiction confirmed.',
  falsePositive:
    'Queue note: REGION B watchlist batch 12 processed overnight. All entries in this batch were ' +
    'auto-cleared by the screening engine and no manual action is required at this stage. ' +
    'Separately, the customer uploaded a new ID for the unrelated name-change task.',
  rawNote:
    'Which touch is this review: <1st>\n' +
    'Issues found: Customer has Low Sanctions indication\n' +
    'Indication \u2013 <ID Place of birth>\n' +
    'Suspected Region \u2013 REGION C\n' +
    'Documents required \u2013 <Test Personsson> must have approved ID + POR outside of restricted jurisdiction.',
  bridgeInput:
    'Data comparison validated >>> approved documents >>> customer notified'
};