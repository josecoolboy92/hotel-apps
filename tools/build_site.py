#!/usr/bin/env python3
"""Builds the two hotel websites from site/:
   info/                          the free website on GitHub Pages (no booking)
   downloads/hotel-website-full.zip  the website with booking, to upload to Ethio telecom (or any) hosting
   downloads/hotel-website-free.zip  the free website as files, for any other free host
Run from the repo root: python3 tools/build_site.py"""
import os, shutil, zipfile, glob
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(R, 'site')
def rd(p): return open(os.path.join(R, p), encoding='utf-8').read()
def wr(p, t):
    os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8').write(t)

# 1. free website on GitHub Pages, next to site/
html = rd('site/index.html').replace('href="site.css"', 'href="../site/site.css"').replace('src="site.js"', 'src="../site/site.js"')
wr(os.path.join(R, 'info', 'index.html'), html)
wr(os.path.join(R, 'info', 'config.js'), "/* The free website: rooms, photos and services, no online booking. */\nwindow.SITE_MODE = 'info';\nwindow.SITE_ASSETS = '../';\n")

# 2. stand-alone packages
HT = """# Hotel website. Always use https, cache photos and fonts, no folder listing.
Options -Indexes
DirectoryIndex index.html
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteCond %{HTTPS} off
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
</IfModule>
<IfModule mod_expires.c>
ExpiresActive On
ExpiresByType image/jpeg "access plus 30 days"
ExpiresByType image/png "access plus 30 days"
ExpiresByType font/woff2 "access plus 1 year"
ExpiresByType text/html "access plus 0 seconds"
ExpiresByType application/javascript "access plus 1 hour"
ExpiresByType text/css "access plus 1 hour"
</IfModule>
<IfModule mod_headers.c>
Header set X-Content-Type-Options "nosniff"
Header set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>
"""
README = """HOTEL WEBSITE - HOW TO PUT IT ON YOUR HOSTING
=============================================

1. In your hosting control panel (cPanel), open "File Manager".
2. Open the folder "public_html".
3. Upload this zip file there, then choose "Extract".
4. Make sure index.html is directly inside public_html (not inside another folder).
5. Open your domain (for example https://yourhotel.com.et). The website appears.

You only upload these files once. Rooms, photos, prices, texts, Amharic words and
online booking are all changed from the management app (Website tab) or the
Outreach app; the website reads them by itself. Upload again only when you get
a new version of the files.

Hidden file: ".htaccess" makes the site always use https. In File Manager, turn on
"Show hidden files" to see it.

የሆቴሉን ድረ ገጽ በሆስቲንግ ላይ ማስቀመጥ
=====================================
1. በሆስቲንግ መቆጣጠሪያ ገጽ (cPanel) ውስጥ "File Manager" ይክፈቱ።
2. "public_html" የሚለውን ፎልደር ይክፈቱ።
3. ይህን zip ፋይል እዚያ ይጫኑ (Upload)፣ ከዚያ "Extract" ይምረጡ።
4. index.html በቀጥታ public_html ውስጥ መሆኑን ያረጋግጡ።
5. የድረ ገጽዎን አድራሻ ይክፈቱ፤ ድረ ገጹ ይታያል።

ፋይሎቹን አንድ ጊዜ ብቻ ይጫናሉ። ክፍሎች፣ ፎቶዎች፣ ዋጋዎች፣ ጽሑፎች እና የኦንላይን ቦታ ማስያዝ
ከማኔጅመንት አፑ (Website) ወይም ከ Outreach አፑ ይቀየራሉ።
"""
def package(mode, zname):
    out = os.path.join(R, 'downloads', 'build-' + mode)
    shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
    h = rd('site/index.html').replace('../shared/fonts.css', 'assets/fonts.css').replace('../shared/sitecfg.js', 'sitecfg.js').replace('../outreach/icon-192.png', 'assets/icon-192.png')
    wr(os.path.join(out, 'index.html'), h)
    wr(os.path.join(out, 'site.css'), rd('site/site.css').replace('../shared/fonts/', 'assets/fonts/'))
    shutil.copy(os.path.join(S, 'site.js'), out); shutil.copy(os.path.join(R, 'shared', 'sitecfg.js'), out)
    wr(os.path.join(out, 'config.js'), "window.SITE_MODE = '%s';\nwindow.SITE_ASSETS = 'assets/';\n" % mode)
    wr(os.path.join(out, 'assets', 'fonts.css'), rd('shared/fonts.css'))
    for f in glob.glob(os.path.join(R, 'shared', 'fonts', '*')):
        os.makedirs(os.path.join(out, 'assets', 'fonts'), exist_ok=True); shutil.copy(f, os.path.join(out, 'assets', 'fonts'))
    os.makedirs(os.path.join(out, 'assets', 'outreach', 'img'), exist_ok=True)
    for f in glob.glob(os.path.join(R, 'outreach', 'img', '*.jpg')): shutil.copy(f, os.path.join(out, 'assets', 'outreach', 'img'))
    shutil.copy(os.path.join(R, 'outreach', 'icon-192.png'), os.path.join(out, 'assets', 'icon-192.png'))
    wr(os.path.join(out, '.htaccess'), HT); wr(os.path.join(out, 'README.txt'), README)
    z = os.path.join(R, 'downloads', zname)
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
        for root, _, files in os.walk(out):
            for f in files:
                p = os.path.join(root, f); zf.write(p, os.path.relpath(p, out))
    shutil.rmtree(out)
    print(zname, os.path.getsize(z) // 1024, 'KB')
package('full', 'hotel-website-full.zip')
package('info', 'hotel-website-free.zip')
