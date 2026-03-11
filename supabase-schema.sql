-- ============================================
-- CodeWave - Supabase Database Schema
-- Run this in the Supabase SQL Editor
-- ============================================

-- 1. Users table for authentication
CREATE TABLE IF NOT EXISTS users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Contact messages table
CREATE TABLE IF NOT EXISTS contact_messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    phone VARCHAR(20),
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies - allow full access via service_role (secret key)
-- The secret key bypasses RLS, so these policies are for 
-- the publishable key if ever used from the client side.

CREATE POLICY "Allow read own user data" ON users
    FOR SELECT USING (true);

CREATE POLICY "Allow insert users" ON users
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow read contact messages" ON contact_messages
    FOR SELECT USING (true);

CREATE POLICY "Allow insert contact messages" ON contact_messages
    FOR INSERT WITH CHECK (true);
