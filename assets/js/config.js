/* Degelsame Hotel: contact settings.

   This is the one file to edit when a contact detail changes. Anything left as
   an empty string ('') is hidden on the site instead of showing a dead link.

   Verified: phone 573222 and handle @Degelsamehotel (hotel's own material);
   full address supplied by the owner on 26 Nov 2026. Everything else below is
   still empty and waiting for the hotel to supply it (see README.md,
   "Missing information"). */
window.DEGELSAME = {
  phoneDisplay: '573222',
  phoneTel: '573222',          // add the full international form when known, e.g. '+252...'

  whatsapp: '252638774429',    // 063 877 4429 (supplied 6 Dec 2026). International digits only. Enables the WhatsApp buttons.
  email: '',                   // e.g. 'reservations@degelsamehotel.com'. Enables the email buttons.

  /* Optional: an HTTPS form endpoint that accepts JSON (for example a
     Formspree form URL). When set, the enquiry form is sent here directly.
     When empty, the form prepares the message for phone, WhatsApp or email. */
  formEndpoint: '',

  social: {
    facebook: '',              // full profile URLs, e.g. 'https://www.facebook.com/...'
    instagram: '',
    x: ''
  },
  socialHandle: '@Degelsamehotel',

  address: 'Jigjiga Yar, Goolada Hoose, 26 June District, Hargeisa, Somaliland',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=Degelsame%20Hotel%20Jigjiga%20Yar%20Hargeisa'
};
