/*
  MACRODICE configuration.
  Only PUBLIC values belong here. NEVER put a Paystack/Flutterwave SECRET key in this file:
  anything in front-end code can be read by every visitor.
*/
window.MACRODICE_CONFIG = {
  // Your Paystack PUBLIC key (starts with pk_test_ or pk_live_). Leave empty to run checkout in demo mode.
  PAYSTACK_PUBLIC_KEY: '',

  // Product prices from DummyJSON are in USD. Prices are shown and charged in naira using this rate.
  // Update it to the current rate before going live.
  USD_TO_NGN: 1500,

  // Optional backend endpoint that verifies a payment with Paystack (using your SECRET key on the server).
  // It must accept POST { reference, amount } and answer { status: 'success' } when the payment is confirmed.
  VERIFY_URL: ''
};
