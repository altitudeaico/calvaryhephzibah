// ── CALVARY OS — SHARED SHELL ──────────────────────────────────────────────

// ── SUPABASE ──────────────────────────────────────────────────────────────────
const SUPA_URL = 'https://pfycvgbrsbecznkcikwt.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBmeWN2Z2Jyc2JlY3pua2Npa3d0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUzNzY1NDgsImV4cCI6MjA5MDk1MjU0OH0.xw_DSmC0brKC7K9H-rxNG0HKKDi4I-dNSEoZKERvHcQ';

const sbHeaders = {
  'apikey': SUPA_KEY,
  'Authorization': `Bearer ${SUPA_KEY}`,
  'Content-Type': 'application/json'
};

async function sbFetch(path) {
  try {
    const res = await fetch(`${SUPA_URL}/rest/v1/${path}`, { headers: sbHeaders });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  } catch(e) { console.warn('sbFetch error:', e); return null; }
}

async function sbPost(table, data) {
  try {
    const res = await fetch(`${SUPA_URL}/rest/v1/${table}`, {
      method: 'POST',
      headers: { ...sbHeaders, 'Prefer': 'return=representation' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  } catch(e) { console.warn('sbPost error:', e); return null; }
}

async function sbPatch(table, match, data) {
  try {
    const res = await fetch(`${SUPA_URL}/rest/v1/${table}?${match}`, {
      method: 'PATCH',
      headers: { ...sbHeaders, 'Prefer': 'return=representation' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  } catch(e) { console.warn('sbPatch error:', e); return null; }
}

async function sbDelete(table, match) {
  try {
    const res = await fetch(`${SUPA_URL}/rest/v1/${table}?${match}`, {
      method: 'DELETE',
      headers: sbHeaders
    });
    if (!res.ok) throw new Error(res.status);
    return true;
  } catch(e) { console.warn('sbDelete error:', e); return false; }
}

function sbAuthHeaders(accessToken, extra){
  return {
    'apikey': SUPA_KEY,
    'Authorization': `Bearer ${accessToken || SUPA_KEY}`,
    'Content-Type': 'application/json',
    ...(extra || {})
  };
}

async function sbAuthFetch(path, accessToken){
  const res = await fetch(`${SUPA_URL}/rest/v1/${path}`, {
    headers: sbAuthHeaders(accessToken)
  });
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch(e) { body = text; }
  return { ok: res.ok, status: res.status, body };
}

const COS = {

  // ── USERS ─────────────────────────────────────────────────────────────────
  // Users log in with a magic link (primary) or username + PIN (fallback).
  // Display names (`name`) are used in the UI for admins/leads but never
  // shown on the login screen itself — so team members don't see who else
  // is on the platform. Optional `email` is a fallback mapping used only
  // when the cos_user_emails table has not been migrated yet.
  users: [
    { id:1,  name:'Bolaji Olatoye',          username:'bolatoye',  role:'Operations Lead',  level:'admin', pin:'bp_yhwbc0',  sections:['sunday','worship','media','midweek','departments','admin'], active:true, email:'bolaji@calvaryhephzibah.co.uk' },
    { id:2,  name:'Pastor Shade Olatoye',    username:'pshade',    role:'General Overseer', level:'admin', pin:'bp_yhvw22',  sections:['sunday','worship','media','midweek','departments','admin'], active:true },
    { id:3,  name:'Scott Shokoya',           username:'sshokoya',  role:'Media Lead',       level:'lead',  pin:'bp_yhu7vp',  sections:['sunday','media'], active:true },
    { id:4,  name:'Caster Martins',          username:'cmartins',  role:'Worship Lead',     level:'lead',  pin:'bp_yhsq3p',  sections:['sunday','worship'], active:true },
    { id:5,  name:'Morayo Ogungbenro',       username:'morayo',    role:'Worship',          level:'team',  pin:'bp_yhu1z9',  sections:['sunday','worship'], active:true },
    { id:6,  name:'Laolu Ogungbenro',        username:'laolu',     role:'Worship',          level:'team',  pin:'bp_yhu4ed',  sections:['sunday','worship'], active:true },
    { id:7,  name:'Bolaji Adebanjo',         username:'badebanjo', role:'Worship',          level:'team',  pin:'bp_yhrx9h',  sections:['sunday','worship'], active:true },
    { id:8,  name:'Auntie Pauline Tulloch',  username:'pauline',   role:'Operations Lead',  level:'lead',  pin:'bp_yhwnt1',  sections:['sunday','departments'], active:true },
    { id:9,  name:'Pastor Gbenga Adebanjo',  username:'pgbenga',   role:'Leadership',       level:'lead',  pin:'bp_yhtdhh',  sections:['sunday','departments','midweek'], active:true },
    { id:10, name:'Pastor Kayode Ogungbenro',username:'pkayode',   role:'Leadership',       level:'lead',  pin:'bp_yhruv9',  sections:['sunday','departments'], active:true },
    { id:11, name:'Sister Petty',            username:'petty',     role:'Operations',       level:'team',  pin:'bp_yhxd39',  sections:['sunday','departments'], active:true },
    { id:12, name:'Chinedu',                 username:'chinedu',   role:'Media',            level:'team',  pin:'bp_yi1slh',  sections:['sunday','media'], active:true },
    { id:13, name:'Terrel',                  username:'terrel',    role:'Media',            level:'team',  pin:'bp_yi1v0l',  sections:['sunday','media'], active:true },
    { id:14, name:'Tavoy',                   username:'tavoy',     role:'Media',            level:'team',  pin:'bp_yi1u9x',  sections:['sunday','media'], active:true },
    { id:15, name:'Noah',                    username:'noah',      role:'Media',            level:'team',  pin:'bp_yi1wp1',  sections:['sunday','media'], active:true },
    { id:16, name:'Esther',                  username:'esther',    role:'Worship',          level:'team',  pin:'bp_yhsmkl',  sections:['sunday','worship'], active:true },
    { id:17, name:'Michael Kabalu',          username:'mkabalu',   role:'Worship',          level:'team',  pin:'bp_yhtbwl',  sections:['sunday','worship'], active:true },
    { id:18, name:'Edmund',                  username:'edmund',    role:'Worship',          level:'team',  pin:'bp_yhu5z9',  sections:['sunday','worship'], active:true },
  ],

  // ── AUTH ──────────────────────────────────────────────────────────────────
  currentUser: null,
  originalUser: null,        // when impersonating, this is the real admin
  authSession: null,         // Supabase session after magic-link sign-in
  _pinEntry: '',
  _pinTarget: null,
  _loginMode: 'email',       // 'email' | 'pin' | 'sent'
  _pendingEmail: '',
  _requiredSection: null,
  _emailTableReady: null,    // null unknown, true/false after first lookup

  hashPin(p){ let h=5381; for(let i=0;i<p.length;i++) h=((h<<5)+h)^p.charCodeAt(i); return'bp_'+(h>>>0).toString(36); },

  init(requiredSection){
    this._requiredSection = requiredSection || null;
    return this._boot();
  },

  async _boot(){
    const authScreen = document.getElementById('auth-screen');
    if(this._urlHasAuthCallback() && authScreen){
      authScreen.innerHTML = '<div class="auth-wrap"><div class="auth-h">Signing you in…</div><div class="auth-sub">Checking your magic link.</div></div>';
    }

    try {
      const callback = await this._consumeAuthCallback();
      if(callback && callback.error){
        this._clearLocalSession();
        this._renderLoginForm({ error: callback.error });
        return;
      }
      if(callback && callback.session){
        const granted = await this._completeMagicLogin(callback.session);
        if(!granted) return;
      } else {
        await this._restoreSession();
      }
    } catch(e){
      console.warn('COS auth boot error:', e);
      this._clearLocalSession();
      this._renderLoginForm({ error: 'Could not finish signing in. Try again, or use your PIN.' });
      return;
    }

    if(this.currentUser){
      if(this._requiredSection && !this.hasAccess(this._requiredSection)){
        window.location.href = 'index.html';
        return;
      }
      this._launchApp();
      return;
    }
    this._renderLoginForm();
  },

  _storageGet(key){
    try {
      const local = localStorage.getItem(key);
      if(local) return local;
    } catch(e){}
    try { return sessionStorage.getItem(key); } catch(e){ return null; }
  },

  _storageSet(key, value){
    try { localStorage.setItem(key, value); } catch(e){}
    try { sessionStorage.setItem(key, value); } catch(e){}
  },

  _storageRemove(key){
    try { localStorage.removeItem(key); } catch(e){}
    try { sessionStorage.removeItem(key); } catch(e){}
  },

  _persistSession(){
    if(this.currentUser) this._storageSet('cos_session', JSON.stringify(this.currentUser));
    else this._storageRemove('cos_session');
    if(this.originalUser) this._storageSet('cos_original', JSON.stringify(this.originalUser));
    else this._storageRemove('cos_original');
    if(this.authSession) this._storageSet('cos_auth', JSON.stringify(this.authSession));
    else this._storageRemove('cos_auth');
  },

  _clearLocalSession(){
    this.currentUser = null;
    this.originalUser = null;
    this.authSession = null;
    this._storageRemove('cos_session');
    this._storageRemove('cos_original');
    this._storageRemove('cos_auth');
    this._storageRemove('cos_pkce_verifier');
  },

  _redirectUrl(){
    return window.location.origin + window.location.pathname + window.location.search;
  },

  _urlHasAuthCallback(){
    const hash = window.location.hash || '';
    const params = new URLSearchParams(window.location.search);
    return hash.includes('access_token=') || hash.includes('error=') ||
      params.has('code') || params.has('token_hash') || params.has('error');
  },

  _stripAuthFromUrl(){
    const url = new URL(window.location.href);
    ['code','token_hash','type','error','error_code','error_description'].forEach(k => url.searchParams.delete(k));
    const hash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
    const hashParams = new URLSearchParams(hash);
    const authHash = hashParams.has('access_token') || hashParams.has('error') || hashParams.has('refresh_token');
    const clean = url.pathname + (url.searchParams.toString() ? '?' + url.searchParams.toString() : '') + (authHash ? '' : url.hash);
    history.replaceState({}, document.title, clean);
  },

  _parseHashParams(){
    const hash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
    return new URLSearchParams(hash);
  },

  async _consumeAuthCallback(){
    const hashParams = this._parseHashParams();
    const query = new URLSearchParams(window.location.search);
    const errorDesc = hashParams.get('error_description') || query.get('error_description') || hashParams.get('error') || query.get('error');
    if(errorDesc){
      this._stripAuthFromUrl();
      return { error: decodeURIComponent(String(errorDesc).replace(/\+/g, ' ')) };
    }

    if(hashParams.get('access_token')){
      const session = {
        access_token: hashParams.get('access_token'),
        refresh_token: hashParams.get('refresh_token'),
        expires_at: hashParams.get('expires_at') ? Number(hashParams.get('expires_at')) : (Math.floor(Date.now()/1000) + Number(hashParams.get('expires_in') || 3600)),
        token_type: hashParams.get('token_type') || 'bearer'
      };
      this._stripAuthFromUrl();
      const hydrated = await this._hydrateSession(session);
      if(!hydrated) return { error: 'That sign-in link is invalid or has expired. Request a new one.' };
      return { session: hydrated };
    }

    if(query.get('token_hash')){
      const verified = await this._verifyTokenHash(query.get('token_hash'), query.get('type') || 'email');
      this._stripAuthFromUrl();
      if(!verified) return { error: 'That sign-in link is invalid or has expired. Request a new one.' };
      return { session: verified };
    }

    if(query.get('code')){
      const exchanged = await this._exchangePkceCode(query.get('code'));
      this._stripAuthFromUrl();
      if(!exchanged) return { error: 'Could not finish sign-in on this device. Open the magic link on the same phone or computer that requested it, or request a new link.' };
      return { session: exchanged };
    }

    return null;
  },

  async _hydrateSession(session){
    if(!session || !session.access_token) return null;
    try {
      const res = await fetch(`${SUPA_URL}/auth/v1/user`, {
        headers: sbAuthHeaders(session.access_token)
      });
      if(!res.ok) return null;
      const user = await res.json();
      return {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at || (Math.floor(Date.now()/1000) + 3600),
        token_type: session.token_type || 'bearer',
        email: (user.email || '').toLowerCase(),
        user_id: user.id
      };
    } catch(e){
      console.warn('hydrate session failed', e);
      return null;
    }
  },

  async _refreshAuthSession(session){
    if(!session || !session.refresh_token) return null;
    try {
      const res = await fetch(`${SUPA_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: sbAuthHeaders(null),
        body: JSON.stringify({ refresh_token: session.refresh_token })
      });
      if(!res.ok) return null;
      const data = await res.json();
      return this._hydrateSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token || session.refresh_token,
        expires_at: data.expires_at || (Math.floor(Date.now()/1000) + Number(data.expires_in || 3600)),
        token_type: data.token_type
      });
    } catch(e){
      console.warn('refresh session failed', e);
      return null;
    }
  },

  async _verifyTokenHash(tokenHash, type){
    try {
      const res = await fetch(`${SUPA_URL}/auth/v1/verify`, {
        method: 'POST',
        headers: sbAuthHeaders(null),
        body: JSON.stringify({ type: type || 'email', token_hash: tokenHash })
      });
      if(!res.ok) return null;
      const data = await res.json();
      return this._hydrateSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: data.expires_at || (Math.floor(Date.now()/1000) + Number(data.expires_in || 3600)),
        token_type: data.token_type
      });
    } catch(e){
      console.warn('token hash verify failed', e);
      return null;
    }
  },

  async _exchangePkceCode(code){
    let verifier = null;
    try { verifier = localStorage.getItem('cos_pkce_verifier'); } catch(e){}
    if(!verifier) return null;
    try {
      const res = await fetch(`${SUPA_URL}/auth/v1/token?grant_type=pkce`, {
        method: 'POST',
        headers: sbAuthHeaders(null),
        body: JSON.stringify({ auth_code: code, code_verifier: verifier })
      });
      if(!res.ok) return null;
      const data = await res.json();
      try { localStorage.removeItem('cos_pkce_verifier'); } catch(e){}
      return this._hydrateSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: data.expires_at || (Math.floor(Date.now()/1000) + Number(data.expires_in || 3600)),
        token_type: data.token_type
      });
    } catch(e){
      console.warn('PKCE exchange failed', e);
      return null;
    }
  },

  async _restoreSession(){
    try {
      const s = this._storageGet('cos_session');
      if(s) this.currentUser = JSON.parse(s);
      const orig = this._storageGet('cos_original');
      if(orig) this.originalUser = JSON.parse(orig);
      const auth = this._storageGet('cos_auth');
      if(auth) this.authSession = JSON.parse(auth);
    } catch(e){
      this._clearLocalSession();
      return;
    }

    if(this.authSession){
      const now = Math.floor(Date.now()/1000);
      if(!this.authSession.expires_at || this.authSession.expires_at - 60 < now){
        const refreshed = await this._refreshAuthSession(this.authSession);
        if(!refreshed){
          this._clearLocalSession();
          return;
        }
        this.authSession = refreshed;
      } else {
        const hydrated = await this._hydrateSession(this.authSession);
        if(!hydrated){
          const refreshed = await this._refreshAuthSession(this.authSession);
          if(!refreshed){
            this._clearLocalSession();
            return;
          }
          this.authSession = refreshed;
        } else {
          this.authSession = hydrated;
        }
      }

      const mapped = await this._resolveMappedUser(this.authSession.email, this.authSession.access_token);
      if(!mapped){
        await this._rejectUnmappedEmail();
        return;
      }
      if(!this.originalUser){
        this.currentUser = mapped;
      } else {
        const stillActive = this.users.find(u => u.id === this.currentUser?.id && u.active);
        if(!stillActive) this.currentUser = mapped;
      }
      this._persistSession();
      return;
    }

    if(this.currentUser){
      const fresh = this.users.find(u => u.id === this.currentUser.id && u.active);
      if(!fresh){
        this._clearLocalSession();
        return;
      }
      if(!this.originalUser) this.currentUser = fresh;
      this._persistSession();
    }
  },

  _fallbackUserByEmail(email){
    const needle = (email || '').trim().toLowerCase();
    if(!needle) return null;
    return this.users.find(u => u.active && (u.email || '').toLowerCase() === needle) || null;
  },

  async _lookupEmailMapping(email, accessToken){
    const needle = (email || '').trim().toLowerCase();
    if(!needle) return { tableReady: this._emailTableReady, userId: null };
    const result = await sbAuthFetch(
      `cos_user_emails?select=user_id,email&email=eq.${encodeURIComponent(needle)}`,
      accessToken
    );
    if(result.status === 404 || (result.body && result.body.code === 'PGRST205')){
      this._emailTableReady = false;
      return { tableReady: false, userId: null };
    }
    if(!result.ok){
      return { tableReady: this._emailTableReady, userId: null, error: true };
    }
    this._emailTableReady = true;
    const row = Array.isArray(result.body) ? result.body[0] : null;
    return { tableReady: true, userId: row ? row.user_id : null };
  },

  async _resolveMappedUser(email, accessToken){
    const lookup = await this._lookupEmailMapping(email, accessToken);
    if(lookup.error) return null;
    let userId = lookup.userId;
    if(!lookup.tableReady){
      const fallback = this._fallbackUserByEmail(email);
      return fallback || null;
    }
    if(!userId) return null;
    return this.users.find(u => u.id === userId && u.active) || null;
  },

  async _completeMagicLogin(session){
    this.authSession = session;
    const mapped = await this._resolveMappedUser(session.email, session.access_token);
    if(!mapped){
      await this._rejectUnmappedEmail();
      return false;
    }
    this.currentUser = mapped;
    this.originalUser = null;
    this._persistSession();
    return true;
  },

  async _rejectUnmappedEmail(){
    const token = this.authSession && this.authSession.access_token;
    this._clearLocalSession();
    if(token){
      try {
        await fetch(`${SUPA_URL}/auth/v1/logout`, {
          method: 'POST',
          headers: sbAuthHeaders(token)
        });
      } catch(e){}
    }
    this._renderLoginForm({
      error: "Your email isn't set up on Calvary OS yet — contact an admin"
    });
  },

  async _signOutRemote(){
    const token = this.authSession && this.authSession.access_token;
    if(!token) return;
    try {
      await fetch(`${SUPA_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: sbAuthHeaders(token)
      });
    } catch(e){}
  },

  async loadEmailMappings(){
    const token = this.authSession && this.authSession.access_token;
    if(!token) return { tableReady: false, rows: [], needsMagicLink: true };
    const result = await sbAuthFetch('cos_user_emails?select=user_id,email,updated_at&order=user_id.asc', token);
    if(result.status === 404 || (result.body && result.body.code === 'PGRST205')){
      this._emailTableReady = false;
      return { tableReady: false, rows: [], needsMagicLink: false };
    }
    if(!result.ok) return { tableReady: true, rows: [], error: true, needsMagicLink: false };
    this._emailTableReady = true;
    return { tableReady: true, rows: Array.isArray(result.body) ? result.body : [], needsMagicLink: false };
  },

  async saveUserEmail(userId, email){
    const token = this.authSession && this.authSession.access_token;
    if(!token) return { ok: false, error: 'Sign in with your magic link to update emails.' };
    const cleaned = (email || '').trim().toLowerCase();
    if(cleaned && !/^[^@]+@[^@]+\.[^@]+$/.test(cleaned)){
      return { ok: false, error: 'Enter a valid email address.' };
    }
    if(!cleaned){
      const del = await fetch(`${SUPA_URL}/rest/v1/cos_user_emails?user_id=eq.${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: sbAuthHeaders(token)
      });
      if(del.status === 404) return { ok: false, error: 'Email table is not set up yet. Run the SQL migration first.' };
      if(!del.ok) return { ok: false, error: 'Could not remove that email.' };
      return { ok: true };
    }
    const res = await fetch(`${SUPA_URL}/rest/v1/cos_user_emails?on_conflict=user_id`, {
      method: 'POST',
      headers: sbAuthHeaders(token, { 'Prefer': 'resolution=merge-duplicates,return=representation' }),
      body: JSON.stringify({ user_id: userId, email: cleaned })
    });
    if(res.status === 404) return { ok: false, error: 'Email table is not set up yet. Run the SQL migration first.' };
    if(!res.ok){
      let detail = 'Could not save that email.';
      try {
        const body = await res.json();
        if(body && body.message) detail = body.message;
      } catch(e){}
      return { ok: false, error: detail };
    }
    return { ok: true };
  },

  hasAccess(section){
    if(!this.currentUser) return false;
    if(this.currentUser.level === 'admin') return true;
    // Rehearsal Studio is available to anyone with worship access
    if(section === 'rehearsal') return (this.currentUser.sections||[]).includes('worship');
    // Control Room is available to anyone with media or sunday access
    if(section === 'controlroom') {
      const s = this.currentUser.sections || [];
      return s.includes('media') || s.includes('sunday') || s.includes('worship');
    }
    // Crew is available to anyone authenticated — visible to band, media,
    // leadership and operations so they can see who's setting up. Edit-gating
    // (admin/lead vs team) happens inside crew.html itself.
    if(section === 'crew') return true;
    return (this.currentUser.sections||[]).includes(section);
  },

  // ── LOGIN FORM ─────────────────────────────────────────────────
  // Primary: email magic link. Secondary: username + 4-digit PIN so nobody
  // is locked out before their email is configured.
  //
  // Mobile-specific considerations handled here:
  //  - Inputs are 16px font-size to prevent iOS Safari auto-zoom on focus
  //  - Inputs and button are min 48px tall for reliable tap targets
  //  - autocapitalize=none + autocorrect=off so mobile keyboards don't mangle
  //    emails or usernames
  //  - Autofill styling overridden with an inset box-shadow hack so Safari's
  //    yellow autofill background doesn't wreck the clean look
  //  - Logo block margin collapses below 600px to avoid wasting vertical
  //    space when the virtual keyboard is up
  _loginStyles(){
    return `
      <style>
        .cos-login-wrap{width:100%;max-width:380px;}
        .cos-login-logo{display:flex;align-items:center;gap:12px;margin-bottom:28px;}
        @media(max-width:600px){ .cos-login-logo{margin-bottom:20px;} }
        .cos-login-logo-icon{width:46px;height:46px;background:var(--red);border-radius:var(--r12);display:flex;align-items:center;justify-content:center;flex-shrink:0;}
        .cos-login-logo-icon svg{width:20px;height:20px;}
        .cos-login-logo-name{font-size:18px;font-weight:700;color:var(--ink);line-height:1.1;}
        .cos-login-logo-sub{font-size:12px;color:var(--ink-4);margin-top:1px;}
        .cos-login-heading{font-size:22px;font-weight:700;color:var(--ink);margin-bottom:4px;line-height:1.2;}
        .cos-login-sub{font-size:14px;color:var(--ink-3);margin-bottom:22px;line-height:1.5;}
        .cos-login-form{display:flex;flex-direction:column;gap:14px;}
        .cos-login-field{display:flex;flex-direction:column;gap:6px;}
        .cos-login-label{font-size:11px;font-weight:700;color:var(--ink-3);letter-spacing:0.5px;text-transform:uppercase;}
        .cos-login-input{padding:14px 16px;border:1.5px solid var(--ink-5);border-radius:var(--r12);font-family:'Poppins',sans-serif;font-size:16px;background:var(--white);color:var(--ink);min-height:48px;-webkit-appearance:none;box-sizing:border-box;width:100%;transition:border-color 0.15s;}
        .cos-login-input:focus{outline:none;border-color:var(--red);box-shadow:0 0 0 3px rgba(196,30,42,0.12);}
        .cos-login-input-pin{letter-spacing:6px;font-variant-numeric:tabular-nums;text-align:center;font-size:18px;}
        .cos-login-input-pin::placeholder{letter-spacing:6px;color:var(--ink-5);}
        .cos-login-input:-webkit-autofill,
        .cos-login-input:-webkit-autofill:hover,
        .cos-login-input:-webkit-autofill:focus{
          -webkit-box-shadow:0 0 0 1000px var(--white) inset !important;
          -webkit-text-fill-color:var(--ink) !important;
          caret-color:var(--ink);
        }
        .cos-login-btn{padding:14px 16px;border:none;background:var(--red);color:white;border-radius:var(--r12);font-family:'Poppins',sans-serif;font-size:15px;font-weight:600;cursor:pointer;min-height:48px;margin-top:4px;transition:background 0.1s;}
        .cos-login-btn:hover{background:var(--red-d);}
        .cos-login-btn:active{transform:scale(0.98);}
        .cos-login-btn:disabled{opacity:0.65;cursor:default;}
        .cos-login-btn-ghost{background:transparent;color:var(--ink-3);border:1.5px solid var(--ink-5);}
        .cos-login-btn-ghost:hover{background:var(--bg);color:var(--ink);}
        .cos-login-msg{font-size:13px;color:var(--red);min-height:18px;text-align:center;margin-top:6px;font-weight:500;}
        .cos-login-msg.ok{color:var(--green);}
        .cos-login-toggle{background:none;border:none;color:var(--ink-3);font-family:'Poppins',sans-serif;font-size:13px;font-weight:600;cursor:pointer;min-height:48px;padding:8px 0;}
        .cos-login-toggle:hover{color:var(--red);}
        .cos-login-sent{background:var(--green-light);border:1px solid var(--green-mid);border-radius:var(--r12);padding:14px 16px;font-size:14px;color:var(--ink-2);line-height:1.5;}
      </style>`;
  },

  _loginLogo(){
    return `
        <div class="cos-login-logo">
          <div class="cos-login-logo-icon">
            <svg viewBox="0 0 16 16" fill="none"><rect x="6.5" y="1" width="3" height="14" rx="0.5" fill="white"/><rect x="1" y="5.5" width="14" height="3" rx="0.5" fill="white"/></svg>
          </div>
          <div>
            <div class="cos-login-logo-name">Calvary OS</div>
            <div class="cos-login-logo-sub">Calvary Hephzibah</div>
          </div>
        </div>`;
  },

  _renderLoginForm(opts){
    const auth = document.getElementById('auth-screen');
    if(!auth) return;
    auth.classList.remove('gone');
    const error = (opts && opts.error) || '';
    const mode = this._loginMode || 'email';
    let body = '';
    if(mode === 'pin'){
      body = `
        <div class="cos-login-heading">Welcome back</div>
        <div class="cos-login-sub">Sign in with your username and PIN.</div>
        <div class="cos-login-form">
          <div class="cos-login-field">
            <label class="cos-login-label" for="login-username">Username</label>
            <input type="text" id="login-username" class="cos-login-input"
                   autocomplete="username"
                   autocapitalize="none" autocorrect="off" spellcheck="false"
                   placeholder="yourname"
                   onkeydown="if(event.key==='Enter'){document.getElementById('login-pin').focus();}">
          </div>
          <div class="cos-login-field">
            <label class="cos-login-label" for="login-pin">PIN</label>
            <input type="password" id="login-pin" class="cos-login-input cos-login-input-pin"
                   autocomplete="current-password"
                   inputmode="numeric" pattern="[0-9]*" maxlength="4"
                   placeholder="••••"
                   onkeydown="if(event.key==='Enter'){COS._submitLogin();}"
                   oninput="this.value=this.value.replace(/[^0-9]/g,'');if(this.value.length===4){setTimeout(()=>COS._submitLogin(),80);}">
          </div>
          <button type="button" class="cos-login-btn" onclick="COS._submitLogin()">Sign in</button>
          <button type="button" class="cos-login-toggle" onclick="COS._setLoginMode('email')">Sign in with email instead</button>
          <div id="login-msg" class="cos-login-msg">${error}</div>
        </div>`;
    } else if(mode === 'sent'){
      const safeEmail = (this._pendingEmail || '').replace(/</g, '');
      body = `
        <div class="cos-login-heading">Check your email</div>
        <div class="cos-login-sub">We sent a magic link to <strong>${safeEmail}</strong>. Open it on this phone or computer to sign in.</div>
        <div class="cos-login-form">
          <div class="cos-login-sent">The link expires shortly and can only be used once. If it does not arrive, check spam or resend.</div>
          <button type="button" class="cos-login-btn" id="login-resend" onclick="COS._sendMagicLink(true)">Resend magic link</button>
          <button type="button" class="cos-login-btn cos-login-btn-ghost" onclick="COS._setLoginMode('email')">Use a different email</button>
          <button type="button" class="cos-login-toggle" onclick="COS._setLoginMode('pin')">Sign in with PIN instead</button>
          <div id="login-msg" class="cos-login-msg">${error}</div>
        </div>`;
    } else {
      body = `
        <div class="cos-login-heading">Welcome back</div>
        <div class="cos-login-sub">Enter your email and we will send you a magic link. No PIN to remember.</div>
        <div class="cos-login-form">
          <div class="cos-login-field">
            <label class="cos-login-label" for="login-email">Email</label>
            <input type="email" id="login-email" class="cos-login-input"
                   autocomplete="email"
                   autocapitalize="none" autocorrect="off" spellcheck="false"
                   placeholder="you@example.com"
                   value="${(this._pendingEmail || '').replace(/"/g, '')}"
                   onkeydown="if(event.key==='Enter'){COS._sendMagicLink();}">
          </div>
          <button type="button" class="cos-login-btn" id="login-send" onclick="COS._sendMagicLink()">Send magic link</button>
          <button type="button" class="cos-login-toggle" onclick="COS._setLoginMode('pin')">Sign in with PIN instead</button>
          <div id="login-msg" class="cos-login-msg">${error}</div>
        </div>`;
    }
    auth.innerHTML = `${this._loginStyles()}<div class="cos-login-wrap">${this._loginLogo()}${body}</div>`;
    if(window.innerWidth > 600){
      setTimeout(() => {
        const focusId = mode === 'pin' ? 'login-username' : (mode === 'email' ? 'login-email' : null);
        const el = focusId && document.getElementById(focusId);
        if(el) el.focus();
      }, 50);
    }
  },

  _setLoginMode(mode){
    this._loginMode = mode;
    this._renderLoginForm();
  },

  _setLoginMsg(text, ok){
    const msg = document.getElementById('login-msg');
    if(!msg) return;
    msg.textContent = text || '';
    msg.classList.toggle('ok', !!ok);
  },

  async _sendMagicLink(isResend){
    const emailInput = document.getElementById('login-email');
    const email = ((emailInput && emailInput.value) || this._pendingEmail || '').trim().toLowerCase();
    if(!email || !/^[^@]+@[^@]+\.[^@]+$/.test(email)){
      this._setLoginMsg('Enter a valid email address');
      return;
    }
    this._pendingEmail = email;
    const btn = document.getElementById(isResend ? 'login-resend' : 'login-send');
    if(btn){ btn.disabled = true; btn.textContent = isResend ? 'Sending…' : 'Sending…'; }
    this._setLoginMsg('');
    try {
      const redirectTo = this._redirectUrl();
      const res = await fetch(`${SUPA_URL}/auth/v1/otp?redirect_to=${encodeURIComponent(redirectTo)}`, {
        method: 'POST',
        headers: sbAuthHeaders(null),
        body: JSON.stringify({ email, create_user: true })
      });
      if(!res.ok){
        let detail = 'Could not send the magic link. Try again in a minute.';
        try {
          const body = await res.json();
          if(res.status === 429) detail = 'Please wait a minute before requesting another link.';
          else if(body && (body.msg || body.error_description || body.message)){
            detail = body.msg || body.error_description || body.message;
          }
        } catch(e){}
        this._setLoginMsg(detail);
        if(btn){ btn.disabled = false; btn.textContent = isResend ? 'Resend magic link' : 'Send magic link'; }
        return;
      }
      this._loginMode = 'sent';
      this._renderLoginForm();
      this._setLoginMsg(isResend ? 'A new link is on its way.' : '', true);
    } catch(e){
      this._setLoginMsg('Network error. Check your connection and try again.');
      if(btn){ btn.disabled = false; btn.textContent = isResend ? 'Resend magic link' : 'Send magic link'; }
    }
  },

  _submitLogin(){
    const userInput = document.getElementById('login-username');
    const pinInput = document.getElementById('login-pin');
    const msg = document.getElementById('login-msg');
    if(!userInput || !pinInput) return;
    const username = userInput.value.trim().toLowerCase();
    const pin = pinInput.value.trim();
    if(!username || !pin){
      msg.textContent = 'Enter both username and PIN';
      return;
    }
    const target = this.users.find(u => u.active && u.username.toLowerCase() === username);
    if(!target || this.hashPin(pin) !== target.pin){
      msg.textContent = 'Invalid username or PIN';
      pinInput.value = '';
      pinInput.focus();
      return;
    }
    msg.textContent = '';
    this.authSession = null;
    this._storageRemove('cos_auth');
    this.currentUser = target;
    this.originalUser = null;
    this._persistSession();
    this._launchApp();
  },

  // ── LEGACY AUTH HELPERS (retained for backwards compat) ────────
  // These are kept so any inline onclick calls in old HTML stubs don't throw,
  // but they're effectively no-ops now since the login form replaces the stub.
  _renderUsers(){ /* superseded by _renderLoginForm */ },
  _selectUser(id){ /* superseded */ },
  _goBack(){ /* superseded */ },
  pk(d){ /* superseded */ },
  pdel(){ /* superseded */ },
  _updateDots(){ /* superseded */ },
  _checkPin(){ /* superseded */ },

  _showAuthStep(stepId){
    // Only used by legacy HTML stubs. The new login form manages its own DOM.
    document.querySelectorAll('.auth-step').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(stepId);
    if(el) el.classList.add('active');
  },

  _launchApp(){
    this._persistSession();
    const auth = document.getElementById('auth-screen');
    const app = document.getElementById('app');
    if(auth) auth.classList.add('gone');
    if(app) app.classList.add('visible');
    // Set user in topbar
    const av = document.getElementById('tb-av');
    const nm = document.getElementById('tb-name');
    if(av) av.textContent = this._initials(this.currentUser.name);
    if(nm) nm.textContent = this.currentUser.name.split(' ')[0];
    // Apply nav visibility
    this._applyNav();
    // Render impersonation banner if active
    this._renderImpersonationBanner();
    // Call page init if defined
    if(typeof pageInit === 'function') pageInit();
  },

  _applyNav(){
    if(!this.currentUser) return;
    document.querySelectorAll('[data-section]').forEach(el=>{
      const s = el.getAttribute('data-section');
      if(s && !this.hasAccess(s)) el.style.display='none';
    });
  },

  // ── IMPERSONATION ─────────────────────────────────────────────────────────
  // Admins can view the app as another user to see what they see. The real
  // admin identity is preserved in originalUser so they can exit cleanly.
  impersonate(userId){
    // Guard: only real admins can impersonate, and only non-admins
    const actor = this.originalUser || this.currentUser;
    if(!actor || actor.level !== 'admin'){
      this.toast('Only admins can do that');
      return;
    }
    const target = this.users.find(u => u.id === userId && u.active);
    if(!target){ this.toast('User not found'); return; }
    if(target.level === 'admin'){
      this.toast("Can't impersonate another admin");
      return;
    }
    if(target.id === actor.id){
      this.toast("That's you");
      return;
    }
    // Save original (only if not already impersonating — we don't overwrite it)
    if(!this.originalUser){
      this.originalUser = this.currentUser;
    }
    this.currentUser = target;
    this._persistSession();
    // Full page reload so all access-gated UI re-renders cleanly
    window.location.reload();
  },

  exitImpersonation(){
    if(!this.originalUser) return;
    this.currentUser = this.originalUser;
    this.originalUser = null;
    this._persistSession();
    window.location.reload();
  },

  _renderImpersonationBanner(){
    // Remove any existing banner
    const existing = document.getElementById('imp-banner');
    if(existing) existing.remove();
    document.body.classList.remove('has-imp-banner');

    if(!this.originalUser) return;  // not impersonating — no banner

    // Inject banner at top of body
    const bar = document.createElement('div');
    bar.id = 'imp-banner';
    bar.innerHTML = `
      <span class="imp-dot">●</span>
      <span class="imp-msg">
        Viewing as <strong>${this.currentUser.name}</strong>
        <span class="imp-sub">· You are logged in as ${this.originalUser.name}</span>
      </span>
      <button class="imp-btn" onclick="COS.exitImpersonation()">← Exit view</button>
      <button class="imp-btn imp-btn-ghost" onclick="COS.signOut()">Log out</button>
    `;
    document.body.insertBefore(bar, document.body.firstChild);
    document.body.classList.add('has-imp-banner');
  },

  signOut(){
    const redirect = 'index.html';
    this._signOutRemote().finally(() => {
      this._clearLocalSession();
      window.location.href = redirect;
    });
  },

  // ── NAVIGATION ────────────────────────────────────────────────────────────
  navTo(page, el){
    document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
    // Only remove active from onclick nav items — not from <a href> module links
    document.querySelectorAll('.nav-item[onclick], .mob-nav-btn').forEach(n=>n.classList.remove('active'));
    const pg = document.getElementById('pg-'+page);
    if(pg) pg.classList.add('active');
    if(el) el.classList.add('active');
    // Sync sidebar — only onclick items
    document.querySelectorAll('.nav-item[onclick]').forEach(n=>{
      if((n.getAttribute('onclick')||'').includes("'"+page+"'")) n.classList.add('active');
    });
    // Update topbar section label
    const lbl = document.getElementById('tb-section');
    if(lbl && el) lbl.textContent = el.textContent?.trim()||'';
  },

  // ── UTILS ─────────────────────────────────────────────────────────────────
  _initials(name){
    return name.split(' ').slice(0,2).map(n=>n[0]).join('').toUpperCase();
  },

  toast(msg){
    const t = document.getElementById('toast');
    if(!t) return;
    t.textContent=msg;
    t.classList.add('show');
    setTimeout(()=>t.classList.remove('show'),2500);
  },

  openModal(id){ const m=document.getElementById(id); if(m) m.classList.add('open'); },
  closeModal(id){ const m=document.getElementById(id); if(m) m.classList.remove('open'); },

  fmt(n){ return'£'+Math.abs(n).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2}); },
  fmtDate(d){ return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); },
  fmtDateShort(d){ return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'}); },

  // ── SLIDE VIEWER ──────────────────────────────────────────────────────────
  _svBriefs: [],
  _svCurrent: 0,
  _svSlide: 0,

  openSlides(briefs, id){
    this._svBriefs = Array.isArray(briefs) ? briefs : [briefs];
    this._svCurrent = id !== undefined ? id : 0;
    this._svSlide = 0;
    this._renderSlide();
    document.getElementById('slide-viewer').classList.add('open');
  },

  closeSlides(){
    document.getElementById('slide-viewer').classList.remove('open');
  },

  svNext(){
    const brief = this._svBriefs[this._svCurrent];
    if(!brief) return;
    if(this._svSlide >= brief.slides.length-1){ this.closeSlides(); return; }
    this._svSlide++;
    this._renderSlide();
  },

  svPrev(e){
    if(e) e.stopPropagation();
    if(this._svSlide<=0) return;
    this._svSlide--;
    this._renderSlide();
  },

  _renderSlide(){
    const brief = this._svBriefs[this._svCurrent];
    if(!brief) return;
    const slide = brief.slides[this._svSlide];
    const total = brief.slides.length;
    document.getElementById('sv-title').textContent = brief.title||'';
    document.getElementById('sv-counter').textContent = `${this._svSlide+1} / ${total}`;
    // Dots
    document.getElementById('sv-dots').innerHTML = brief.slides.map((_,i)=>
      `<div class="sv-dot${i===this._svSlide?' on':''}" style="width:${i===this._svSlide?20:4}px;"></div>`
    ).join('');
    // Buttons
    document.querySelector('.sv-prev').style.opacity = this._svSlide===0?'0.3':'1';
    document.querySelector('.sv-next').textContent = this._svSlide===total-1?'Done ✓':'Next →';
    // Content
    let html='';
    if(slide.type==='say'){
      html=`<div class="sv-say"><div class="sv-say-label">${slide.label||'Say this'}</div><div class="sv-say-text">"${slide.content}"</div></div>`;
    } else {
      if(slide.content) html+=`<div class="sv-slide-heading">${slide.content.replace(/\n/g,'<br>')}</div>`;
      if(slide.bullets?.length) html+=`<ul class="sv-slide-bullets">${slide.bullets.map(b=>`<li>${b}</li>`).join('')}</ul>`;
    }
    if(slide.note) html+=`<div class="sv-note">${slide.note}</div>`;
    document.getElementById('sv-slide-content').innerHTML=html;
  },

};

// Keyboard support for PIN
document.addEventListener('keydown', e=>{
  const pinActive = document.getElementById('step-pin')?.classList.contains('active');
  if(pinActive){
    if(e.key>='0'&&e.key<='9') COS.pk(e.key);
    if(e.key==='Backspace') COS.pdel();
  }
  // Slide viewer
  const svOpen = document.getElementById('slide-viewer')?.classList.contains('open');
  if(svOpen){
    if(e.key==='ArrowRight'||e.key===' ') COS.svNext();
    if(e.key==='ArrowLeft') COS.svPrev();
    if(e.key==='Escape') COS.closeSlides();
  }
});
