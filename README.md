# GeoNotes

GeoNotes is a simple offline-first Progressive Web App (PWA) for saving notes with photos and GPS location. Built with plain HTML, CSS, and JavaScript.

**Live Demo (HTTPS):** https://rhmvvcyb3r.github.io/GeoNotes-PWA_APP/

## Features

- **Installable PWA:** Uses `manifest.json` with app metadata, `start_url`, `display: standalone`, theme color, and `192x192` / `512x512` icons.
- **3 Views with Consistent Navigation:**
  1. **Notes (`#notes`):** Shows all saved notes with photos, location, date, and a delete button.
  2. **New Note (`#add`):** Form to create a note using the camera and GPS location.
  3. **Info (`#info`):** Shows online/offline status, saved note count, offline capabilities, and a button to delete all notes.
- **Offline Support:** Uses a Service Worker (`sw.js`) and the Cache API for application files, and `localStorage` for saved notes. Displays an offline banner informing the user which features work offline.
- **Responsive Design:** Single column on mobile screens and a 2-column grid on wider screens.

## Native Device Features

1. **Camera (`navigator.mediaDevices.getUserMedia`)**
   - Opens the device camera in a `<video>` element on the **New Note** screen (with a file/camera picker fallback).
   - Clicking **Take Photo** draws the frame onto a `<canvas>`, resizes it to max `400px` wide, converts it to JPEG (`toDataURL`), and stops the camera stream.

2. **Geolocation (`navigator.geolocation.getCurrentPosition`)**
   - Reads the user's latitude and longitude on the **New Note** screen.
   - Uses OpenStreetMap Nominatim to convert coordinates into a street/city address when online (or from cache), and keeps raw GPS coordinates when offline.

## Caching Strategies

`sw.js` uses a different caching strategy depending on the resource type:

| Resource Type | Strategy | Justification |
| --- | --- | --- |
| Icons (`icons/*.png`) and `manifest.json` | **Cache First** | Static assets rarely change; loading them directly from cache is instant and saves bandwidth. |
| App Shell (`index.html`, `style.css`, `app.js`) | **Stale-While-Revalidate** | Loads cached files immediately for fast startup and offline use while updating them in the background. |
| Geocoding API (`nominatim.openstreetmap.org`) | **Network First** | Tries to fetch fresh address data over the network first and falls back to the cached response when offline. |

User notes are saved in `localStorage` so saved data stays available offline across all views.

## Technologies and Dependencies

- **Technologies:** HTML5, CSS3, Vanilla JavaScript (ES6)
- **Dependencies:** None (no external libraries, frameworks, or build tools)
- **External API (optional online feature):** OpenStreetMap Nominatim reverse geocoding

## Running Locally

Service Workers, Camera, and Geolocation require HTTPS or `localhost`.

```bash
git clone https://github.com/rhmvvCYB3R/GeoNotes-PWA_APP.git
cd GeoNotes-PWA_APP
python3 -m http.server 8000
```

Open `http://localhost:8000` in your browser. To test offline mode, enable **Offline** in DevTools (**Network** or **Application -> Service Workers**) and reload.
