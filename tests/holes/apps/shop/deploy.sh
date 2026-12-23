#!/bin/sh
set -e
npm test
rsync -az --delete --exclude node_modules --exclude shop.db ./ shop@tea.example:/srv/shop/
ssh shop@tea.example 'cd /srv/shop && npm ci --omit=dev && node src/migrate.js && systemctl --user restart shop'
