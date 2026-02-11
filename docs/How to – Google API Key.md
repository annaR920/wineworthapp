# How to Get a Google Geocoding API Key

This guide walks you through getting a Google Geocoding API key from scratch.

---

## Step 1: Create a Google Cloud Account

1. Go to [https://cloud.google.com](https://cloud.google.com).
2. Click **Get started for free** (or **Console** if you already have a Google account).
3. Sign in with your Google account (Gmail).
4. Accept the terms of service.
5. You may be asked to enter billing information. Google offers a free tier with $300 in credits for new accounts. You will not be charged unless you manually upgrade.

---

## Step 2: Create a Project

1. In the Google Cloud Console, click the project dropdown at the top-left of the page (it may say "Select a project" or show an existing project name).
2. Click **New Project**.
3. Enter a project name (e.g., `WineWorth`).
4. Click **Create**.
5. Make sure your new project is selected in the top-left dropdown.

---

## Step 3: Enable the Geocoding API

1. Open the navigation menu (three horizontal lines, top-left corner).
2. Go to **APIs & Services** > **Library**.
3. In the search bar, type **Geocoding API**.
4. Click the result labeled **Geocoding API** (under Google Maps Platform).
5. Click the blue **Enable** button.

---

## Step 4: Create an API Key

1. Open the navigation menu again.
2. Go to **APIs & Services** > **Credentials**.
3. Click **+ Create Credentials** at the top of the page.
4. Select **API Key**.
5. A dialog will appear with your new key. **Copy it** — you will need it in Step 6.

---

## Step 5: Restrict Your API Key (Recommended)

Restricting your key prevents unauthorized use and unexpected charges.

1. In the dialog from Step 4, click **Edit API Key** (or find the key in the Credentials list and click its name).
2. Under **API restrictions**, select **Restrict key**.
3. In the dropdown, check **Geocoding API** only.
4. Click **Save**.

---

## Step 6: Add the Key to Your Project

1. In the root of your WineWorth project, open (or create) a file called `.env.local`.
2. Add the following line, replacing `YOUR_KEY_HERE` with the key you copied:

```
GOOGLE_GEOCODING_API_KEY=YOUR_KEY_HERE
```

3. Save the file.
4. **Important:** `.env.local` should already be listed in `.gitignore`. Never commit API keys to version control.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `GOOGLE_GEOCODING_API_KEY environment variable is not set` | Make sure `.env.local` exists in the project root and contains the key. Restart the dev server after adding it. |
| `Geocoding API error: 403` | The API may not be enabled for your project, or the key is restricted to a different API. Revisit Steps 3 and 5. |
| `REQUEST_DENIED` in the API response | Billing may not be enabled on your Google Cloud project. Go to **Billing** in the Cloud Console and link a billing account. |
| `OVER_QUERY_LIMIT` | You have exceeded the free usage tier. Check your quota under **APIs & Services** > **Geocoding API** > **Quotas**. |
