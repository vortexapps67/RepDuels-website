const fs = require('fs');
const path = require('path');

const ROOT = __dirname + '/..';
const PUBLIC_DIR = path.join(ROOT, 'public');
const ASSETS_DIR = path.join(ROOT, 'assets');

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// Clean and create public directory
if (fs.existsSync(PUBLIC_DIR)) {
  fs.rmSync(PUBLIC_DIR, { recursive: true, force: true });
}
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

// Copy static HTML files
const htmlFiles = [
  'index.html',
  'app.html',
  'how-it-works.html',
  'features.html',
  'leaderboard.html',
  'pricing.html',
  'faq.html',
  'privacy.html',
  'terms.html',
  'cookies.html',
  'admin.html',
  'app-design.html'
];

for (const file of htmlFiles) {
  const srcPath = path.join(ROOT, file);
  if (fs.existsSync(srcPath)) {
    fs.copyFileSync(srcPath, path.join(PUBLIC_DIR, file));
  }
}

// Copy CSS & JS (including chatbot)
['styles.css', 'script.js', 'firebase-client.js', 'admin.js', 'chatbot.js'].forEach(file => {
  const srcPath = path.join(ROOT, file);
  if (fs.existsSync(srcPath)) {
    fs.copyFileSync(srcPath, path.join(PUBLIC_DIR, file));
  }
});

// Copy assets directory
if (fs.existsSync(ASSETS_DIR)) {
  copyDir(ASSETS_DIR, path.join(PUBLIC_DIR, 'assets'));
}

// Create _headers file for additional caching
const headers = `
# Static assets - 1 year cache
/assets/*  Cache-Control: public, max-age=31536000, immutable
/*.png     Cache-Control: public, max-age=31536000, immutable
/*.jpg     Cache-Control: public, max-age=31536000, immutable
/*.svg     Cache-Control: public, max-age=31536000, immutable
/*.ico     Cache-Control: public, max-age=31536000, immutable
/*.woff    Cache-Control: public, max-age=31536000, immutable
/*.woff2   Cache-Control: public, max-age=31536000, immutable

# Unhashed root JS/CSS and HTML - revalidate on each request
/*.js      Cache-Control: public, max-age=0, must-revalidate
/*.css     Cache-Control: public, max-age=0, must-revalidate
/*.html    Cache-Control: public, max-age=0, must-revalidate

# API routes - no cache
/api/*     Cache-Control: no-store
`;
fs.writeFileSync(path.join(PUBLIC_DIR, '_headers'), headers.trim());

console.log('Build complete! Output in ./public');
console.log('Files copied:', fs.readdirSync(PUBLIC_DIR).join(', '));