# Unbury

Turn forgotten screenshots into actions.

**Live demo:**  https://unbury-app.netlify.app/

## The problem

We screenshot events, deadlines, places and coupon codes, then forget them in the gallery. Unbury digs them up and turns each one into something you can act on.

## How it works

1. **Pick** up to 20 screenshots, or tap **Try sample screenshots**.
2. **Read:** Tesseract.js extracts the text inside your browser.
3. **Sort:** simple rules label each card Code, Deadline, Event, Place or Check this.
4. **Swipe:** right to act, left to dump. You can edit any card.
5. **Act:** download a calendar file, open Google Maps or copy the code.
6. **Share** a recap card that shows counts only.


## Privacy

- No login, backend, analytics or AI API calls.
- Screenshots are not uploaded. Cards are saved in your browser (IndexedDB).
- The first visit downloads the app, OCR files and Google Fonts, which are then cached for offline use.
- Tapping **Open Maps** sends the place search to Google.

## Tech

React, Tesseract.js, IndexedDB, Workbox (PWA), Google AI Studio.

## Run locally

```bash
npm install
npm run dev
```

Production build: `npm run build` (output in `dist/`).

## Known limits

- OCR can misread stylish fonts, posters and low-quality images.
- Recognition is set up for English.
- Rules can mislabel a card, so check it before acting.
- Clearing browser data deletes saved cards.
