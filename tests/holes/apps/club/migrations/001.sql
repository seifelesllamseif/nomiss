CREATE TABLE members (id serial PRIMARY KEY, email text UNIQUE NOT NULL, name text NOT NULL, password text NOT NULL, desk boolean NOT NULL DEFAULT false);
CREATE TABLE bookings (id serial PRIMARY KEY, member_id int NOT NULL REFERENCES members(id) ON DELETE CASCADE, court int NOT NULL CHECK (court BETWEEN 1 AND 6),
  day date NOT NULL, hour int NOT NULL CHECK (hour BETWEEN 7 AND 21));
CREATE INDEX ON bookings (day);
