USE convene_db;

-- Each corporate sign-in address must identify exactly one sponsor.
CREATE UNIQUE INDEX uq_sponsor_email ON SponsorEmail (email);
