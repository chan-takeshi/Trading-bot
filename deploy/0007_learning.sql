ALTER TABLE accounts ADD COLUMN experience TEXT CHECK (experience IN ('new','practice','regular'));
ALTER TABLE accounts ADD COLUMN goal TEXT CHECK (goal IN ('research','strategy','desks'));
