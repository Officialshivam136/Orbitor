# Google Play Submission Checklist

- [ ] Public HTTPS URLs for Privacy Policy and Terms (host these docs as web pages; add to the Play listing and OAuth consent screen)
- [ ] Data safety form — declare: phone number, messages, audio, calendar info, emails (if Gmail kept), app activity, diagnostics. Encrypted in transit: yes. Deletion request: yes (URL required).
- [ ] Account/data deletion URL + in-app deletion path
- [ ] Android wrapper app (none in repo yet) with targetSdk meeting the current Play requirement
- [ ] Content rating questionnaire; target audience 18+
- [ ] Financial features declaration (UPI QR generation) — confirm category with lawyer
- [ ] Google OAuth verification (consent screen, domain, demo video); CASA assessment if Gmail restricted scopes are kept
- [ ] Meta Business verification for the WhatsApp production number
- [ ] Support email and developer contact on the listing
