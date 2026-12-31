# Tharun Mada · Full-stack and Android developer

**[Open my portfolio](https://tharun-mada.vercel.app/)** · [Work experience](https://tharun-mada.vercel.app/#experience) · [LinkedIn](https://www.linkedin.com/in/tharun-mada-b23238299/)

I build web and Android apps and automate data workflows with Python. At Headrun Technologies, I worked on freight tracking, web crawlers and generative AI tools. At DRDL, I trained a classifier to identify aircraft in radar data.

This repository contains my portfolio website and its interactive browser demos. The site runs on HTML, CSS, JavaScript and Canvas.

## Try the projects

| Demo | What to try |
| --- | --- |
| [Espressoulster Coffee](https://tharun-mada.vercel.app/#coffee) | Switch between dine-in and takeaway. Add a cold brew to the cappuccino and croissant to take the sample total from ₹280 to ₹460. |
| [Interactive table planner](https://tharun-mada.vercel.app/android-restaurant-ordering) | Move the slider from five guests to eight. The planner switches from one six-seat table to two tables with exactly eight seats. |
| [Transport reservations](https://tharun-mada.vercel.app/#transport) | Choose two passengers for Chennai to Bengaluru. Compare the ₹1,300 sample bus fare with the train and flight options. |

The demos run in the browser. They use sample data and do not send orders, make reservations or process payments.

### How the Android app works

The [Espressoulster Coffee case study](https://tharun-mada.vercel.app/android-restaurant-ordering) follows a customer from scanning a table’s QR code to tracking an order. It also covers takeaway directions with MapLibre, the staff dashboard and the logic behind the seating planner.

### Java transport reservations

[Compare fares for 28 Indian cities](https://tharun-mada.vercel.app/java-transport-reservations). The case study explains how I used Java collections to manage booking histories. The browser demo compares sample fares before tax for up to six passengers.

### Freight monitoring at Headrun

[Try the alert simulator](https://tharun-mada.vercel.app/freight-tracking-automation). Switch between one notification per failure and one per open issue. Six fictional checks show how the same source can recover and fail again. The demo runs in the browser and contains no employer code or shipment data.

## How the portfolio works

- **Opening and navigation** · The introduction plays on entry. Scroll, swipe up or press Escape to move directly to the portfolio. If the browser blocks the Gnani Arko voiceover, the first permitted tap, click or keypress starts it.
- **Portrait** · Scrolling moves through 81 poses stored in one image. The site uses a static portrait for reduced motion and as a fallback. The poses are AI-assisted edits of my profile photo.
- **Pointer effects** · Code fragments and glass ripples follow a mouse or pen. A shared mask keeps them clear of the portrait and controls. The effects stop during scrolling and are disabled for touch and reduced motion.
- **3D scenes** · A background worker renders the interactive models, with a main-thread fallback.

See [the page structure](index.html), [styles](style.css), [demo logic](app.js), [motion effects](motion.js) and [3D renderer](renderer.js).

## Run locally

From the repository root, start a local server with Python 3. No build step or API keys are required.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [the homepage](http://127.0.0.1:8080/), [the Android case study](http://127.0.0.1:8080/android-restaurant-ordering.html), [the transport case study](http://127.0.0.1:8080/java-transport-reservations.html) or [the freight case study](http://127.0.0.1:8080/freight-tracking-automation.html). Use the full `.html` filenames on Python’s server. Vercel serves all three case studies without the extension.

## Assets

Manrope, IBM Plex Mono and DM Serif Display are bundled with their respective Open Font License files. The downloadable résumé is the public version.
