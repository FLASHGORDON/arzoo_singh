# Revive Makeovers · Arzoo Singh

Portfolio website for **Arzoo Singh**, bridal makeup artist, educator and founder of Revive Makeovers. It covers Delhi NCR, Jaipur, Indore, Rewa and destination weddings.

It's a static, single-page site in plain HTML, CSS and JavaScript. There's no build step, framework or dependencies.

## What's on the page

| Section | What it does |
|---|---|
| **The veil** | Intro screen showing "आरज़ू" with the line "A bride's heartfelt wish". Click "Lift the veil", press Enter or scroll to open the site. |
| **Hero** | Her name in Hindi, plus her signature Instagram reel with a sound toggle and a blurred video backdrop. |
| **The Artist** | A short founder intro with her portrait, key numbers and signature styles. |
| **Chapter One · Story** | A timeline with a red "sindoor" line that fills as you scroll. Each point has an animated SVG illustration: the salon, a little girl playing bride, 20 diyas, girls gossiping, a flight map. |
| **Chapter Two · Her Way** | Her four-point approach: stress-free, collaborative, safe space, skin-first. |
| **Chapter Three · The Day** | Interactive tabs that walk through the bridal journey, from consultation to the reveal. |
| **Chapter Four · Experiences** | Flip cards for each service: bridal, pre-wedding functions, engagement/reception, family, destination, brand shoots. |
| **Chapter Five · Classes** | Her makeup classes for under-privileged girls and women, with a class reel. |
| **Chapter Six · Gallery** | A grid of bridal looks with a lightbox. |
| **Say Hello** | A conversational enquiry form (see [The enquiry form](#the-enquiry-form)). |

## Files

```
index.html               all page content and the inline SVG illustrations
styles.css               all styling and animations (palette tokens at the top)
script.js                interactions; the CONFIG block at the top holds contact details
media/                   hero.mp4, hero-bg.mp4, hero-poster.jpg, class.mp4, class-poster.jpg
images/                  arzoo.jpg (portrait) and look-1.jpg … look-9.jpg (gallery)
tools/fetch_instagram.py helper that downloads reels and photos from her Instagram
```

## Run it locally

Open `index.html` in a browser, or serve the folder. Serving it is better, because some browsers restrict video when the page is opened as a file:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Before going live

1. **Contact details.** Edit the `CONFIG` block at the top of `script.js`:
   ```js
   const CONFIG = {
     whatsapp: "91XXXXXXXXXX",     // country code + number, digits only
     email: "hello@example.com",   // booking email
     instagram: "https://www.instagram.com/makeupartist_aarzoo/",
     formEndpoint: "",             // optional, see "The enquiry form"
   };
   ```
2. **Photos.** Add `images/arzoo.jpg` (portrait, about 4:5) and `images/look-1.jpg` … `images/look-9.jpg`. Until you do, an elegant placeholder appears in their place. Gallery captions are in `index.html` under `GALLERY`.
3. **Optional: pull media from Instagram.**
   ```bash
   pip3 install instaloader
   instaloader --login YOUR_INSTAGRAM_USERNAME
   python3 tools/fetch_instagram.py YOUR_USERNAME --auto
   ```
   Run the script with `--help` to pick specific reels and photos by link.

## The enquiry form

The form asks for:

- name
- reason for visiting
- wedding date and city, and which services (brides and families only)
- phone/email
- a message

When it's submitted, the visitor gets two buttons, **Send on WhatsApp** and **Send by email**, both pre-filled with their answers. This works with no backend once `CONFIG.whatsapp` and `CONFIG.email` are set.

To also **save every enquiry automatically**, even if the visitor never taps those buttons, paste an endpoint into `CONFIG.formEndpoint`. Two options are supported.

### Option A: Google Sheets (free, no limit)

Each enquiry becomes a new row in a Google Sheet, and Arzoo can optionally get an email for each one.

1. Create a Google Sheet, then open **Extensions → Apps Script**.
2. Replace the sample code with the contents of [`tools/google-sheets-form.gs`](tools/google-sheets-form.gs) and save. To get an email for each enquiry, set `NOTIFY_EMAIL` at the top.
3. Click **Deploy → New deployment**, choose type **Web app**, set *Execute as: Me* and *Who has access: Anyone*, then deploy and approve the permissions.
4. Copy the Web app URL (it ends in `/exec`) into `CONFIG.formEndpoint` in `script.js`.
5. Open the URL in a browser. It should say the endpoint is live. Then send a test enquiry from the site and check that a row appears.

If you change the script later, publish it again under **Deploy → Manage deployments → Edit → New version**. The URL stays the same.

### Option B: Formspree

[Formspree](https://formspree.io) works with no code changes:

1. Sign up at formspree.io and create a new form. Set the notification email to the inbox where enquiries should arrive.
2. Copy the form's endpoint (it looks like `https://formspree.io/f/abcdwxyz`).
3. Paste it into `CONFIG.formEndpoint` in `script.js` and deploy.
4. Send a test enquiry from the live site and confirm it in Formspree. The first submission has to be verified before emails start arriving.

## Deploying

The site is static, so any static host works. Upload or connect the folder as-is:

- **GitHub Pages:** go to repo Settings → Pages, then deploy from the `main` branch, root folder.
- **Netlify / Vercel / Cloudflare Pages:** connect the repo with no build command, and set the publish directory to `/`.

## Editing notes

- **Colours** are CSS variables at the top of `styles.css`: ivory, sindoor, maroon, gold.
- **Fonts** come from Google Fonts:
  - Cormorant Garamond for headings
  - Jost for body text
  - Tiro Devanagari Hindi for the Hindi text
- **Timeline illustrations** are inline SVGs inside each `.chapter` in `index.html`. Their animations are the `art-*` keyframes in `styles.css`.
- **Motion:** animations start only when a section scrolls into view, and they are switched off for visitors who have turned on "reduce motion" in their device settings.
