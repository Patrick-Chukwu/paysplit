# Production smoke test

A manual pass to run against the live Vercel URL after each deploy. Use a
fresh email address (a `+tag` alias works) so sign-up starts clean. Tick each
line; anything marked **Not in this build** is expected to be missing.

## Before you start

- [ ] In Vercel, `API_BASE_URL` is set for Production (and Preview) to the
      API's `https://…/api/v1` URL. Without it every API call fails with a 500.
- [ ] `curl -sI https://<live-url>/sign-in` shows `Content-Security-Policy`,
      `X-Frame-Options: DENY`, `Referrer-Policy`, `X-Content-Type-Options`,
      `Permissions-Policy` and `Strict-Transport-Security`, and no `X-Powered-By`.
- [ ] Open DevTools: the Console stays free of CSP errors throughout the run.

## Sign up and verify

- [ ] Signed out, `/` shows the landing page. **Login** goes to `/sign-in`,
      **Get Started** to `/sign-up`.
- [ ] On `/sign-up`, enter name and email.
- [ ] The 6-digit code arrives by email. A wrong code shows an error on the
      field; the right one moves on to **Create a password**.
- [ ] The password rules tick off as you type. **Create password** signs you in
      and, for a new account, lands on onboarding (`/onboarding`).
- [ ] DevTools → Application → Cookies: `ps_session` is `HttpOnly`, `Secure`,
      `SameSite=Lax`. `document.cookie` in the Console does not show it.

## KYC

- [ ] Onboarding shows the steps in order (the dashboard also links here until KYC is done).
- [ ] **Profile basics**: choose a country and phone, continue.
- [ ] **Verify your identity**: BVN/NIN (Nigeria) or document upload.
- [ ] **Biometric liveness**: the browser asks for the camera; take or upload a selfie.
- [ ] **Salary income source**: employer, amount, payday, **Save and finish**.
- [ ] The status reaches approved (or **Verification in review**). Until it is
      approved, money actions stay disabled with a reason and a link.

## Wallets and beneficiaries

- [ ] **Destinations** → **Create wallet**: name, category, colour, target.
      **Save wallet** adds it to the list and to the dashboard.
- [ ] Open the wallet: **Edit wallet** saves; delete is refused while it holds money.
- [ ] **Add beneficiary**: pick a bank, enter a 10-digit account; the name
      resolves before saving. Before KYC approval the button explains why it is disabled.
- [ ] The beneficiary count appears under **Your beneficiaries**.
      **Not in this build:** the beneficiary list, detail, edit and delete.

## Split rules

- **Not in this build:** the Split Rules page (`/split-rules` shows Page not
  found), creating a rule, the over-allocation error and **Run now**. Check
  instead that the nav link lands on the 404 page with a way back.

## Transactions, receipt and statement

- [ ] **Transactions** loads with its filters (type, status, dates, search) and
      the URL updates as filters change. With no activity, the empty state shows.
- [ ] **Export statement**: choose a date range and download; a CSV saves and a
      toast confirms. **Export statement** on the dashboard downloads one directly.
- **Not in this build:** transaction rows, transaction detail and the receipt.

## Notifications

- [ ] The bell shows the unread count; it updates within a minute, and when you
      switch back to the tab.
- [ ] `/notifications` shows the empty state, or the unread count with
      **Mark all as read**, which zeroes the bell at once.
- **Not in this build:** individual notification rows and marking one read.

## Settings

- [ ] Avatar menu → **Profile and settings**. Account ID copies; tier and member since show.
- [ ] **Profile details**: change name or phone, **Save details**, the top bar
      updates. Add, then remove, a profile photo (PNG/JPG/WebP, up to 5MB).
- [ ] **Salary account**: account details or the reason they are missing;
      edit salary details and save.
- [ ] **Notification preferences**: toggle a switch, reload, it stays. Push and
      SMS tabs say they are not sent yet.
- [ ] **Change password**: a wrong current password shows a field error and
      keeps you signed in. A correct change keeps you signed in here and signs
      out other devices; log in with the new password elsewhere to confirm.

## Errors and offline

- [ ] DevTools → Network → Offline: the offline banner appears; back online, it
      clears and data refreshes.
- [ ] Any unknown URL shows **Page not found** with a link to the dashboard.

## Sign out

- [ ] Avatar menu → **Sign out** → confirm. You land on `/sign-in`, and
      pressing Back does not show account data.
- [ ] `/dashboard` now redirects to `/sign-in`, and `/` shows the landing page again.
