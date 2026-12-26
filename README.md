# Panel Lab

Control panel & PLC simulation workshop — by Bado (Embadda El Hage).

Build electrical control panels on a DIN-rail board, wire them point to point, and test them live:

- Power: supplies, isolators, breakers, fuses, RCD, contactors, overloads, timers, VFDs, servo drives
- Motors (DOL, star-delta, forward/reverse), heaters, lamps, buttons, sensors, signal towers
- PLCs: compact PLCs, logic modules, modular CPU, S7-300 style CPU 314C + SM321/SM322, with a ladder editor, forcing, timers and counters
- Pneumatics: compressor, air tank, dryer, FRL, valves, cylinders
- HVAC: split AC, condensing unit, fan coil, boiler, thermostats, rooms
- Ready projects, including **PFM Falcon servo** (flow wrapper, drawing SE990810)
- Accounts with email + password (Firebase), projects saved per user
- Print / save as PDF, export PNG / SVG

## Run it

It is a single file: open `index.html` in a browser.

Live site (GitHub Pages): https://embaddahajj-97.github.io/panel-lab/

Accounts: users sign up / sign in with email + password (Firebase Auth, project `panel-lab-bybado`); each user's projects are stored in Firestore under their own account.

## Deploy to Firebase

```
npm install -g firebase-tools
firebase login
firebase deploy
```

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app |
| `firebase.json` | Firebase Hosting + Firestore settings |
| `firestore.rules` | Each user can read/write only their own projects |
| `.firebaserc` | Firebase project ID (`panel-lab-bybado`) |
