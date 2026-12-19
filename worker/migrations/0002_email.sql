-- Kolom tambahan untuk pesan yang masuk lewat Email Routing (Email Worker)
ALTER TABLE messages ADD COLUMN subject TEXT;
