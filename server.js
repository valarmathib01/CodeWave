require('dotenv').config();
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const supabase = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET || 'codewave-secret-key-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// Make user available in all templates
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

// Auth middleware
function requireAuth(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  next();
}

// ── Pages ──

app.get('/', (req, res) => res.render('home', { page: 'home' }));
app.get('/about', (req, res) => res.render('about', { page: 'about' }));
app.get('/services', (req, res) => res.render('services', { page: 'services' }));
app.get('/contact', (req, res) => res.render('contact', { page: 'contact', success: null, error: null }));

// ── Auth ──

app.get('/signup', (req, res) => {
  if (req.session.user) return res.redirect('/dashboard');
  res.render('signup', { page: 'signup', error: null });
});

app.post('/signup', async (req, res) => {
  const { full_name, email, password, confirm_password } = req.body;

  if (!full_name || !email || !password || !confirm_password) {
    return res.render('signup', { page: 'signup', error: 'All fields are required.' });
  }
  if (password.length < 6) {
    return res.render('signup', { page: 'signup', error: 'Password must be at least 6 characters.' });
  }
  if (password !== confirm_password) {
    return res.render('signup', { page: 'signup', error: 'Passwords do not match.' });
  }

  // Check if email already exists
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('email', email)
    .single();

  if (existing) {
    return res.render('signup', { page: 'signup', error: 'Email already registered.' });
  }

  const hash = await bcrypt.hash(password, 10);

  const { error } = await supabase
    .from('users')
    .insert({ full_name, email, password: hash });

  if (error) {
    return res.render('signup', { page: 'signup', error: 'Something went wrong. Please try again.' });
  }

  res.redirect('/login');
});

app.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/dashboard');
  res.render('login', { page: 'login', error: null });
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.render('login', { page: 'login', error: 'All fields are required.' });
  }

  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single();

  if (error || !user) {
    return res.render('login', { page: 'login', error: 'Invalid email or password.' });
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    return res.render('login', { page: 'login', error: 'Invalid email or password.' });
  }

  req.session.user = { id: user.id, full_name: user.full_name, email: user.email };
  res.redirect('/dashboard');
});

app.get('/dashboard', requireAuth, async (req, res) => {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', req.session.user.id)
    .single();

  res.render('dashboard', { page: 'dashboard', profile: user });
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

// ── Contact Form ──

app.post('/contact', async (req, res) => {
  const { name, email, phone, subject, message } = req.body;

  if (!name || !email || !subject || !message) {
    return res.render('contact', { page: 'contact', success: null, error: 'Please fill in all required fields.' });
  }

  const { error } = await supabase
    .from('contact_messages')
    .insert({ name, email, phone: phone || null, subject, message });

  if (error) {
    return res.render('contact', { page: 'contact', success: null, error: 'Something went wrong. Please try again.' });
  }

  res.render('contact', { page: 'contact', success: 'Your message has been sent successfully!', error: null });
});

app.listen(PORT, () => {
  console.log(`CodeWave server running at http://localhost:${PORT}`);
});
