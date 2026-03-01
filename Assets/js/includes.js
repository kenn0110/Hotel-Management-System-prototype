// Includes loader + helpers: load sidebar/header includes, active-link highlighting, sign-out, and summary fetch (with fallback)
(function(){
  function isInPages(){ return location.pathname.includes('/Pages/') || location.pathname.includes('\\Pages\\'); }
  function includesBase(){ return isInPages() ? '../Includes/' : 'Includes/'; }

  async function loadInclude(id, file){
    try{
      const resp = await fetch(file);
      if(!resp.ok) throw new Error('Fetch failed');
      const html = await resp.text();
      document.getElementById(id).innerHTML = html;
    }catch(err){
      // If includes fail (for example when opening files via file://), create a usable fallback
      const container = document.getElementById(id);
      if(!container) return;
      if(id === 'include-sidebar'){
        // Build a simple navigational sidebar so links still work even when fetch is blocked
        const inPages = isInPages();
        const prefix = inPages ? '' : 'Pages/';
        const homeHref = inPages ? '../index.html' : 'index.html';
        const loginHref = inPages ? '../login.html' : 'login.html';
          // choose dashboard based on demo auth role if available
          let dashboardPage = 'receptionist-dashboard.html';
          try{ const a = localStorage.getItem('enamal_demo_auth'); if(a){ const p = JSON.parse(a); if(p && p.role === 'manager') dashboardPage = 'manager-dashboard.html'; } }catch(e){}
          container.innerHTML = `
            <aside class="sidebar" role="navigation" aria-label="Primary navigation">
              <div class="brand">Enamal Hotels</div>
              <nav class="nav">
                <a href="${prefix}${dashboardPage}"><span class="icon" aria-hidden="true"></span><span class="nav-text">Dashboard</span></a>
                <a href="${prefix}rooms.html"><span class="icon" aria-hidden="true"></span><span class="nav-text">Rooms</span></a>
                <a href="${prefix}bookings.html"><span class="icon" aria-hidden="true"></span><span class="nav-text">Bookings</span></a>
                <a href="${prefix}guests.html"><span class="icon" aria-hidden="true"></span><span class="nav-text">Guests</span></a>
                <a data-roles="manager" href="${prefix}reports.html"><span class="icon" aria-hidden="true"></span><span class="nav-text">Reports</span></a>
                <a data-roles="manager" href="${prefix}settings.html"><span class="icon" aria-hidden="true"></span><span class="nav-text">Settings</span></a>
              </nav>
              <div class="spacer"></div>
              <a id="signout-link" class="logout" href="#">Logout</a>
            </aside>
          `;
      } else if(id === 'include-header'){
        container.innerHTML = '<header class="app-header"><div class="header-title">'+(document.body.dataset.pageTitle||'')+'</div></header>';
      }
    }
  }

  function setActiveLinks(){
    const current = location.pathname.split('/').pop();
    document.querySelectorAll('.nav a').forEach(a => {
      const hrefLast = (a.getAttribute('href') || '').split('/').pop();
      if(hrefLast && hrefLast === current){ a.classList.add('active'); }
      else a.classList.remove('active');
    });
  }

  // Hide or disable nav items that are not relevant to the current user's role.
  function hideRoleIrrelevantLinks(){
    try{
      const sidebar = document.getElementById('include-sidebar');
      if(!sidebar) return;
      let role = null;
      try{ const auth = localStorage.getItem('enamal_demo_auth'); const parsed = auth ? JSON.parse(auth) : null; role = parsed && parsed.role ? parsed.role : null; }catch(e){}
      sidebar.querySelectorAll('.nav a').forEach(a => {
        const roles = a.dataset.roles;
        if(!roles) return; // visible to all
        const list = roles.split(',').map(s => s.trim()).filter(Boolean);
        if(!role || list.indexOf(role) === -1){
          a.style.display = 'none';
          a.setAttribute('aria-hidden','true');
        } else {
          a.style.display = '';
          a.removeAttribute('aria-hidden');
        }
      });
    }catch(e){}
  }

  // Adjust sidebar links inserted from the include so they resolve correctly
  function adjustSidebarLinks(){
    const sidebar = document.getElementById('include-sidebar');
    if(!sidebar) return;
    sidebar.querySelectorAll('.nav a').forEach(a => {
      const page = a.dataset.page || a.getAttribute('href') || '';
      if(!page) return;
      // If the anchor already has an absolute/relative path (starts with http or /), leave it
      if(page.startsWith('http') || page.startsWith('/')){ a.setAttribute('href', page); return; }
      // Home and login live at the workspace root; when we're inside Pages/ they need ../ prefix
      if(page === 'index.html'){
        a.setAttribute('href', isInPages() ? '../index.html' : 'index.html');
        return;
      }
      if(page === 'login.html'){
        a.setAttribute('href', isInPages() ? '../login.html' : 'login.html');
        return;
      }
      // Special-case: dashboard link should route users to their role-specific dashboard
      let targetPage = page;
      if((page === 'receptionist-dashboard.html' || page === 'manager-dashboard.html')){
        try{
          const auth = localStorage.getItem('enamal_demo_auth');
          const parsed = auth ? JSON.parse(auth) : null;
          const role = parsed && parsed.role ? parsed.role : null;
          if(role === 'manager') targetPage = 'manager-dashboard.html';
          else if(role === 'receptionist') targetPage = 'receptionist-dashboard.html';
          else targetPage = 'receptionist-dashboard.html';
        }catch(e){ targetPage = 'receptionist-dashboard.html'; }
      }
      // default: if current page is inside Pages/, links stay relative; otherwise prefix with Pages/
      const prefix = isInPages() ? '' : 'Pages/';
      a.setAttribute('href', prefix + targetPage);
    });
  }

  async function signOut(){
    // Attempt server logout, but continue regardless
    try{ await fetch('/api/logout', { method: 'POST', credentials: 'include' }); }catch(e){}
    try{ localStorage.removeItem('authToken'); localStorage.removeItem('enamal_demo_auth'); sessionStorage.clear(); }catch(e){}
    const loginPath = isInPages() ? '../login.html' : 'login.html';
    location.href = loginPath;
  }

  async function loadAll(){
    const base = includesBase();
    await loadInclude('include-sidebar', base + 'sidebar.html');
    // After sidebar is inserted, rewrite its links so they point to the correct relative paths
    try{ adjustSidebarLinks(); }catch(e){}
    try{ hideRoleIrrelevantLinks(); }catch(e){}
    // restore collapsed/open state from storage
    try{ restoreSidebarState(); }catch(e){}
    await loadInclude('include-header', base + 'header.html');
    try{ injectUserIntoHeader(); }catch(e){}
    setActiveLinks();
    // attach sidebar toggle
    try{ attachSidebarToggle(); }catch(e){}
    // attach signout handler if present
    const signout = document.getElementById('signout-link');
    if(signout){ signout.addEventListener('click', function(e){ e.preventDefault(); signOut(); }); }
    // set page title from body data attribute
    const pageTitle = document.body.dataset.pageTitle;
    if(pageTitle){ const el = document.getElementById('page-title'); if(el) el.textContent = pageTitle; }

    // show redirect message toast if set (used when role-guard redirects)
    try{
      const msg = sessionStorage.getItem('enamal_redirect_msg');
      if(msg){ showToast(msg); sessionStorage.removeItem('enamal_redirect_msg'); }
    }catch(e){}
  }

  // Small toast helper
  function showToast(message, timeout){
    timeout = timeout || 4000;
    try{
      let container = document.getElementById('enamal-toast-container');
      if(!container){ container = document.createElement('div'); container.id = 'enamal-toast-container'; container.style.cssText = 'position:fixed;right:16px;top:16px;z-index:9999;display:flex;flex-direction:column;gap:8px;'; document.body.appendChild(container); }
      const t = document.createElement('div'); t.className = 'enamal-toast'; t.style.cssText = 'background:#0f1724;color:#fff;padding:10px 14px;border-radius:8px;box-shadow:0 6px 20px rgba(2,6,23,0.2);font-weight:700;max-width:320px'; t.textContent = message; container.appendChild(t);
      setTimeout(()=>{ try{ t.remove(); }catch(e){} }, timeout);
    }catch(e){}
  }

  // Fetch summary from API with a fallback to mock data
  async function fetchSummaryAndRender(targetIds){
    let data = null;
    try{
      const resp = await fetch('/api/summary', { credentials: 'include' });
      if(resp.ok){ data = await resp.json(); }
    }catch(e){ /* ignore */ }
    if(!data){
      // fallback mock values
      data = { total: 120, available: 34 };
    }
    data.occupied = data.total - data.available;
    if(targetIds.total) document.getElementById(targetIds.total).textContent = data.total;
    if(targetIds.available) document.getElementById(targetIds.available).textContent = data.available;
    if(targetIds.occupied) document.getElementById(targetIds.occupied).textContent = data.occupied;
  }

  // Inject user info into the header (email/name and role)
  function injectUserIntoHeader(){
    try{
      const nameEl = document.getElementById('userName');
      const roleEl = document.getElementById('userRole');
      const greetEl = document.getElementById('userGreeting');
      if(!nameEl && !roleEl) return;
      let auth = null;
      try{ const raw = localStorage.getItem('enamal_demo_auth'); auth = raw ? JSON.parse(raw) : null; }catch(e){}
      if(!auth){ if(nameEl) nameEl.textContent = 'Guest'; if(roleEl) roleEl.textContent = ''; return; }
      const email = auth.email || auth.name || 'User';
      const role = auth.role || '';
      if(nameEl) nameEl.textContent = email;
      if(roleEl) roleEl.textContent = role ? '(' + role + ')' : '';
      if(greetEl) greetEl.textContent = 'Welcome';
    }catch(e){}
  }

  // Expose to global
  window.__includes = { loadAll, fetchSummaryAndRender, signOut, showToast, hideRoleIrrelevantLinks, injectUserIntoHeader };

  // Sidebar toggle: persist collapsed state
  function attachSidebarToggle(){
    const toggle = document.getElementById('sidebarToggle');
    const sidebarContainer = document.getElementById('include-sidebar');
    if(!toggle || !sidebarContainer) return;
    toggle.addEventListener('click', function(){
      const aside = sidebarContainer.querySelector('.sidebar');
      if(!aside) return;
      // on small screens we toggle open class, on larger screens toggle collapsed
      if(window.matchMedia('(max-width:900px)').matches){
        aside.classList.toggle('open');
        // do not persist mobile open state
      } else {
        aside.classList.toggle('collapsed');
        localStorage.setItem('enamal_sidebar_collapsed', aside.classList.contains('collapsed') ? '1' : '0');
      }
    });
  }

  function restoreSidebarState(){
    const sidebarContainer = document.getElementById('include-sidebar');
    if(!sidebarContainer) return;
    const aside = sidebarContainer.querySelector('.sidebar');
    if(!aside) return;
    const val = localStorage.getItem('enamal_sidebar_collapsed');
    if(val === '1' && !window.matchMedia('(max-width:900px)').matches){ aside.classList.add('collapsed'); }
  }

  // Auto-run on DOMContentLoaded for convenience
  document.addEventListener('DOMContentLoaded', function(){
    // Only auto-load if include targets exist
    if(document.getElementById('include-sidebar') || document.getElementById('include-header')){
      loadAll();
    }
  });
})();
