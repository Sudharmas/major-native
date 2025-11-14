Ridersone is a sample full‑stack React Native app with an Express + MongoDB backend that demonstrates a centralized ride booking experience across multiple providers (mock Uber/Ola). It uses MapQuest APIs for geocoding and map display, with centralized API key configuration.

Key highlights
- Centralized API keys with .env fallbacks (MapQuest and MongoDB)
- Directories Users and Drivers (functional split in code) with flows: login/signup, booking, OTP verification, cancellation rules, and ride completion
- Webhooks/endpoints to sync ride states with external platforms’ databases (mocked via external_bookings collection)
- Logging to log_details.txt

Quick start
1) Install dependencies
   npm install

2) Start the backend server (Express + MongoDB)
   - Ensure you have access to MongoDB (Atlas default URI is preconfigured per the task). You can override via .env.
   npm start

3) Start Metro and the RN app (mobile)
   npm run metro
   npm run android
   # or
   npm run ios

Environment variables (.env at project root)
- MAPQUEST_API_KEY: MapQuest API key. Default fallback (for testing): 1kEXTPtRfpFlTaUI55gHXD0u4vfw2yVs
- MONGODB_URI: MongoDB connection URI. Default fallback is prefilled with a sample Atlas URI
- JWT_SECRET: Secret for signing JWT tokens (default: ridersone_dev_secret)
- SERVER_BASE_URL: RN app can use this if needed to override server URL (default in app: http://localhost:4000)

Project layout
- server/ (Express API)
  - index.js: server entry
  - lib/: config, db connector, logger, seed data
  - models/: Users_data, driver_data, rides_data, otp_users, external_bookings
  - routes/:
    - auth: login/signup for users and drivers
    - users: quotes, book, cancel, finalize, ride status
    - drivers: available rides, accept, start (OTP), complete, cancel
    - maps: MapQuest key and autosuggest proxy
    - webhooks: receive status updates from other platforms
    - external: simulate other platforms; list/update their bookings
- src/ (React Native app)
  - AppNavigator.tsx: minimal router and screens
  - api.ts: axios client
  - config.ts: server URL and fetch MapQuest key

Users flow (Directory: Users)
1) Login/Signup with phone/password. Users are stored in collection Users_data
2) Home: options to book a new ride
3) Booking page: choose pickup and drop via MapQuest autosuggest (and static map preview). Quotes are shown per provider/type
4) Book: creates ride in rides_data with active tag, generates rideNumber + OTP in otp_users
5) Cancellation rules: Within 5 minutes if nearest driver >= 2km, else 2 minutes window; after window, raise cancellation applies 50rs penalty (stub)
6) Ride status: shows driver details when accepted, OTP shown until start. Finalize ends ride and removes OTP

Drivers flow (Directory: Drivers)
1) Login/Signup as driver; driver_data collection stores driver profiles
2) View active rides (pending/unassigned). Accept a ride
3) Start ride after entering user’s OTP; complete or cancel (penalty stub)

Cross‑platform sync
- When a ride is booked, an active record is written to external_bookings for both uber and ola to block booking elsewhere
- Webhooks endpoint /api/webhooks/ride-status can receive updates from other platforms to keep statuses in sync
- /api/external endpoints simulate other platforms databases for testing

MapQuest setup and usage
- Client calls /api/maps/key to retrieve the key (centralized). If not configured, the fallback key is used
- Autosuggest is proxied via /api/maps/autosuggest to avoid exposing keys in the app bundle
- Static Map images are used for preview. You can extend to fully interactive maps using react-native-webview and MapQuest tiles if needed

Dummy data and initial setup
- On first server start, the DB seeds: two users, two drivers, and mock entries for external_bookings
- Seed runs only once, tracked by seeds_state collection

Testing quickly
- Start server (npm start) and the app (npm run metro then npm run android/ios)
- Login with: user phone 9000010001, password password
- Or driver phone 8000010001, password password

Logs
- Server appends to log_details.txt in repo root via server/lib/logger.js

Notes
- This repository uses simplified logic for pricing, ETA, and distance based on haversine formula; integrate real provider APIs as replacements where available
- Payment penalties are stubs—replace with your payment gateway integration
# major-native
