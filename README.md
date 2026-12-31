# Tharun Mada — Full-stack and Android developer

[Visit Tharun Mada’s live portfolio](https://tharun-mada.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/tharun-mada-b23238299/)

I’m Tharun Mada, a full-stack developer in the Greater Chennai area. My portfolio covers my Android and web projects, Python automation at Headrun Technologies, and radar classification work at DRDL. I built this site with HTML, CSS, JavaScript and Canvas.

## Android restaurant ordering

[Read the Espressoulster Coffee case study](https://tharun-mada.vercel.app/android-restaurant-ordering). It covers table QR codes, takeaway directions with MapLibre and a staff dashboard. The interactive planner shows how a party of eight can use two tables instead of three.

## Try the demos

- Choose dine-in or takeaway and adjust items to calculate a sample order total.
- Change the party size to see how the café planner chooses tables. It minimizes unused seats and then the number of tables.
- Choose two cities, swap them, select bus, train or flight and adjust the passenger count. These sample fares use the distance between city centres. They do not represent availability or real prices.

Both demos run entirely in the browser. They do not submit bookings, send data or require API keys.

## Run locally

Run `python3 -m http.server 8080` in this directory and open http://localhost:8080. No build step is needed.

## Assets

Manrope, IBM Plex Mono and DM Serif Display are bundled with their respective Open Font License files. The downloadable résumé is the public version.

The introduction uses a Gnani Arko voiceover. The intro starts immediately. Each visit attempts playback once the page is visible. If the browser blocks autoplay, the first permitted tap, click or keypress starts the greeting, even after the intro ends. The page respects reduced motion. Portrait poses are AI-assisted studio edits of my profile picture. The interactive objects are rendered locally with JavaScript, CSS and Canvas.

The portrait uses 81 precomputed frames. A single decoded image supplies the canvas in both directions. The original static portrait remains available for reduced motion and as a fallback.

Short code blocks, glass droplets and ripples follow a mouse or pen. A shared clipping layer protects the portrait, links, forms and draggable globe. Movement effects stop on clicks and scrolling, and are disabled for touch and reduced motion.

The 3D models use a background worker with an on-demand main-thread fallback. Serve the files over HTTP or HTTPS so the browser can load renderer.js.
