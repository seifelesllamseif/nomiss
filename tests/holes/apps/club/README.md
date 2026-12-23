# Court Club

Members of a tennis club book a court and get an email the evening before. The desk sees every booking.

    npm install && npm start
    psql "$DATABASE_URL" -f migrations/001.sql

Merging to main deploys. The reminders run from cron on the same server: `0 18 * * * node src/remind.js`.
