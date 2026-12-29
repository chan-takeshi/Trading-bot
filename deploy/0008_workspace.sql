ALTER TABLE journal ADD COLUMN replay TEXT;
CREATE TABLE workspace_items (
  owner TEXT NOT NULL, kind TEXT NOT NULL, slot TEXT NOT NULL, value TEXT NOT NULL,
  updated TEXT NOT NULL, PRIMARY KEY(owner,kind,slot)
);
