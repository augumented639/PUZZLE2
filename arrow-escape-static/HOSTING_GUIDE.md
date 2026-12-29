# Arrow Escape — Shared Hosting Deployment Guide

Arrow Escape is 100% static (HTML5, CSS3, Vanilla JavaScript). It requires **no Node.js server, no Python server, and no database**.

## 1. Upload via Hostinger File Manager or cPanel
1. Log in to **Hostinger hPanel** (or **cPanel**) and open **File Manager**.
2. Open the **`public_html`** folder (for a subdomain or subfolder, open that folder instead).
3. Upload **`arrow-escape-static.zip`** into `public_html`.
4. Right-click the ZIP file and choose **Extract** directly into `public_html` (so `index.html` sits right inside `public_html/`).
5. Delete the uploaded `.zip` file afterward to keep your folder tidy.

## 2. Connect Your Custom Domain
1. In your registrar (GoDaddy, Namecheap, Hostinger, etc.), point your domain's **A record** to your hosting server IP (or use your host's nameservers).
2. Add your domain inside Hostinger/cPanel under **Domains** / **Addon Domains**, pointing its document root to `public_html`.
3. Wait for DNS propagation (usually 5–30 minutes).

## 3. Enable Free HTTPS / SSL
1. In Hostinger hPanel, open **Security → SSL** and click **Install SSL** (Let's Encrypt) for your domain.
2. Turn on **Force HTTPS** so every visitor loads securely over `https://`.
3. In cPanel, open **SSL/TLS Status** and click **Run AutoSSL**.

## 4. Update SEO URLs (Recommended)
Open `robots.txt` and `sitemap.xml` and replace `https://yourdomain.com` with your real domain URL.

## 5. Updating the Game Later
Just replace the updated files in `public_html` (`index.html`, `css/`, `js/`). Player progress is saved inside each user's browser `localStorage`, so updates preserve unlocked levels and streaks.
