#!/usr/bin/env bash
# Demo data for Chiro: all four roles, 3 approved vendors, 7 products.
# Run AFTER the base seed (npm run seed), which creates the places and categories.
# Safe to run more than once. It needs:
#   - the API running (users are created through POST /auth/register so passwords are hashed by the app)
#   - psql installed
#   - api/.env with DATABASE_URL and DEMO_PASSWORD
# Run from the api/ folder:   bash prisma/seed-demo.sh
set -euo pipefail

cd "$(dirname "$0")/.."
set -a
source .env
set +a

API="${API_URL:-http://localhost:1510}"
# The demo password is never stored in the repository. Set your own in api/.env.
PASSWORD="${DEMO_PASSWORD:-}"
if [[ ${#PASSWORD} -lt 8 || "$PASSWORD" == *['"\']* ]]; then
  echo "Set DEMO_PASSWORD in api/.env: 8 characters or more, no double quotes or backslashes."
  exit 1
fi
DOMAIN="example.com"

# Safety: never write demo data to the shared Neon database by accident.
if [[ "$DATABASE_URL" == *neon.tech* && "${CONFIRM_REMOTE:-}" != "yes" ]]; then
  echo "DATABASE_URL points at Neon. Agree it with the team first, then run:"
  echo "  CONFIRM_REMOTE=yes bash prisma/seed-demo.sh"
  exit 1
fi

sql() { psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -t -A -c "$1"; }

echo "== Checking the base seed"
place() { # neighbourhood name, county name
  sql "SELECT n.id FROM \"Location\" n JOIN \"Location\" t ON n.\"parentId\"=t.id JOIN \"Location\" c ON t.\"parentId\"=c.id WHERE n.name='$1' AND c.name='$2' LIMIT 1;"
}
MILIMANI_ID=$(place Milimani Kisumu)
NYALENDA_ID=$(place Nyalenda Kisumu)
MAMBOLEO_ID=$(place Mamboleo Kisumu)
if [[ -z "$MILIMANI_ID" || -z "$NYALENDA_ID" || -z "$MAMBOLEO_ID" ]]; then
  echo "Kisumu places not found. Run the base seed first:  npm run seed"
  exit 1
fi
CATEGORIES=$(sql "SELECT count(*) FROM \"Category\" WHERE name IN ('Groceries & Produce','Household Essentials');")
if [[ "$CATEGORIES" != "2" ]]; then
  echo "Categories not found. Run the base seed first:  npm run seed"
  exit 1
fi

echo "== Users"
register() { # name, email prefix, location id
  local code
  code=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API/auth/register" \
    -H "Content-Type: application/json" \
    -d "{\"name\":\"$1\",\"email\":\"$2@$DOMAIN\",\"password\":\"$PASSWORD\",\"locationId\":$3}")
  case "$code" in
    201) echo "created  $2@$DOMAIN" ;;
    409) echo "exists   $2@$DOMAIN" ;;
    *)   echo "FAILED ($code) for $2@$DOMAIN. Is the API running at $API?"; exit 1 ;;
  esac
}
register "Demo Admin"   admin    "$MILIMANI_ID"
register "Tasker One"   tasker1  "$MILIMANI_ID"
register "Tasker Two"   tasker2  "$NYALENDA_ID"
register "Vendor One"   vendor1  "$MILIMANI_ID"
register "Vendor Two"   vendor2  "$NYALENDA_ID"
register "Vendor Three" vendor3  "$MAMBOLEO_ID"
register "Buyer One"    buyer1   "$MILIMANI_ID"
register "Buyer Two"    buyer2   "$NYALENDA_ID"

# Nobody can register as ADMIN, RIDER (tasker) or VENDOR, so set those roles here.
# Only the demo accounts are touched.
sql "UPDATE \"User\" SET role='ADMIN' WHERE email='admin@$DOMAIN';"
sql "UPDATE \"User\" SET role='RIDER' WHERE email IN ('tasker1@$DOMAIN','tasker2@$DOMAIN');"
sql "UPDATE \"User\" SET role='VENDOR' WHERE email IN ('vendor1@$DOMAIN','vendor2@$DOMAIN','vendor3@$DOMAIN');"

echo "== Vendors (all APPROVED)"
vendor() { # email prefix, business name, phone, location id, latitude, longitude
  sql "INSERT INTO \"Vendor\" (\"userId\",\"businessName\",phone,\"locationId\",latitude,longitude,status,\"updatedAt\") SELECT u.id,'$2','$3',$4,$5,$6,'APPROVED',now() FROM \"User\" u WHERE u.email='$1@$DOMAIN' ON CONFLICT (\"userId\") DO NOTHING;"
}
# Milimani is close to the buyers, Nyalenda is about 2 km away, Mamboleo about 6 km
# (outside the 3 km "nearby" radius, so it only shows when the buyer widens).
vendor vendor1 "Atieno Fresh Market"  0700000001 "$MILIMANI_ID" -0.1085 34.7525
vendor vendor2 "Omondi General Store" 0700000002 "$NYALENDA_ID" -0.1130 34.7660
vendor vendor3 "Lakeside Grocers"     0700000003 "$MAMBOLEO_ID" -0.0600 34.7760

echo "== Products"
product() { # vendor business name, category, product name, price, stock
  sql "INSERT INTO \"Product\" (\"vendorId\",\"categoryId\",name,price,stock,\"updatedAt\") SELECT v.id,c.id,'$3',$4,$5,now() FROM \"Vendor\" v, \"Category\" c WHERE v.\"businessName\"='$1' AND c.name='$2' AND NOT EXISTS (SELECT 1 FROM \"Product\" p WHERE p.\"vendorId\"=v.id AND p.name='$3');"
}
product "Atieno Fresh Market"  "Groceries & Produce"  "Tomatoes 1kg"            120 50
product "Atieno Fresh Market"  "Groceries & Produce"  "Sukuma wiki bunch"        30 100
product "Atieno Fresh Market"  "Groceries & Produce"  "Fresh tilapia (last one)" 500 1
product "Omondi General Store" "Groceries & Produce"  "Maize flour 2kg"         150 40
product "Omondi General Store" "Household Essentials" "Cooking oil 1L"           320 25
product "Lakeside Grocers"     "Groceries & Produce"  "Rice 2kg"                280 30
product "Lakeside Grocers"     "Household Essentials" "Bar soap"                  90 60

echo
echo "Done. Demo logins use your DEMO_PASSWORD."
echo "  admin@$DOMAIN, tasker1..2@$DOMAIN, vendor1..3@$DOMAIN, buyer1..2@$DOMAIN"