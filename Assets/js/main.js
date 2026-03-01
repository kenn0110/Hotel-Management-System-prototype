// Main UI helpers for the Hotel Management System
// - Simulated login redirect (based on role)
// - Basic form validation for login
// - Sidebar active-link highlighting
// - Mock data helper for summary endpoints

(function(){
	'use strict';

	function pageName(){
		const p = location.pathname.split('/').pop();
		return p || 'index.html';
	}

	// Active-link highlighting for sidebar navs
	function setActiveNav(){
		const current = pageName();
		document.querySelectorAll('.nav a').forEach(a => {
			const href = (a.getAttribute('href')||'').split('/').pop();
			if(href && href === current){
				a.classList.add('active');
			} else {
				a.classList.remove('active');
			}
		});
	}

	// Basic email check
	function isEmail(v){
		return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
	}

	// Inline form error helpers
	function clearFormErrors(form){
		if(!form) return;
		// remove global form error
		const existing = form.querySelector('.form-error'); if(existing) existing.remove();
		// remove field errors and aria-invalid
		form.querySelectorAll('.field-error').forEach(n=>n.remove());
		form.querySelectorAll('[aria-invalid="true"]').forEach(f=>f.removeAttribute('aria-invalid'));
	}

	function showFormError(form, message){
		if(!form) return;
		clearFormErrors(form);
		const div = document.createElement('div'); div.className = 'form-error'; div.style.cssText = 'background:rgba(220,38,38,0.06);color:#991b1b;padding:10px;border-radius:8px;margin-bottom:10px;font-weight:700';
		div.textContent = message;
		form.insertBefore(div, form.firstChild);
	}

	function showFieldError(form, fieldId, message){
		if(!form) return;
		clearFormErrors(form);
		const field = form.querySelector('#'+fieldId);
		if(field){
			field.setAttribute('aria-invalid','true');
			const span = document.createElement('div'); span.className='field-error'; span.style.cssText='color:#b91c1c;font-size:0.85rem;margin-top:6px'; span.textContent = message;
			// insert after field
			if(field.parentNode) field.parentNode.appendChild(span);
		}
	}

	// expose helpers globally
	window.formUtils = window.formUtils || {};
	window.formUtils.clearFormErrors = clearFormErrors;
	window.formUtils.showFormError = showFormError;
	window.formUtils.showFieldError = showFieldError;

	// Login handler: validates fields and redirects to Pages dashboards
	function attachLoginHandler(){
		const form = document.getElementById('loginForm');
		if(!form) return;

		form.addEventListener('submit', function(e){
			e.preventDefault();
			const role = (document.getElementById('role')||{}).value || '';
			const email = (document.getElementById('email')||{}).value || '';
			const password = (document.getElementById('password')||{}).value || '';

			if(window.formUtils) window.formUtils.clearFormErrors(form);
			if(!role){ if(window.formUtils) window.formUtils.showFormError(form,'Please select a role.'); document.getElementById('role').focus(); return; }
			if(!email || !isEmail(email)){ if(window.formUtils) window.formUtils.showFieldError(form,'email','Please enter a valid email address.'); document.getElementById('email').focus(); return; }
			if(!password || password.length < 4){ if(window.formUtils) window.formUtils.showFieldError(form,'password','Please enter a password (min 4 characters).'); document.getElementById('password').focus(); return; }

			// Simulate storing an auth token for demo purposes
			try{ localStorage.setItem('enamal_demo_auth', JSON.stringify({ email: email, role: role, ts: Date.now() })); }catch(e){}

			// Redirect by role
			if(role === 'receptionist'){
				location.href = 'Pages/receptionist-dashboard.html';
			} else if(role === 'manager'){
				location.href = 'Pages/manager-dashboard.html';
			} else {
				if(window.formUtils) window.formUtils.showFormError(form,'Unknown role selected');
			}
		});
	}

	// Mock summary fetch: tries real API but falls back to mock data
	async function fetchSummary(){
		try{
			const res = await fetch('/api/summary', { credentials: 'include' });
			if(res.ok){
				const data = await res.json();
				return data;
			}
		}catch(e){ /* ignore errors and fallback */ }
		// mock fallback
		return { total: 120, available: 34 };
	}

	// Populate summary targets if present
	async function populateSummaryTargets(){
		const totalEl = document.getElementById('totalRooms');
		const availEl = document.getElementById('availableRooms');
		const occEl = document.getElementById('occupiedRooms');
		if(!totalEl && !availEl && !occEl) return;
		const data = await fetchSummary();
		const occupied = (data.total || 0) - (data.available || 0);
		if(totalEl) totalEl.textContent = data.total || 0;
		if(availEl) availEl.textContent = data.available || 0;
		if(occEl) occEl.textContent = occupied || 0;
	}

	// Public API for other scripts / debugging
	window.enamal = window.enamal || {};
	window.enamal.fetchSummary = fetchSummary;

	// Cross-tab real-time sync helpers: use BroadcastChannel when available, otherwise fallback to localStorage events
	(function(){
		const channelName = 'enamal_channel_v1';
		const bc = (typeof BroadcastChannel !== 'undefined') ? new BroadcastChannel(channelName) : null;
		function handleIncoming(msg){
			try{
				const { type, payload } = msg;
				window.dispatchEvent(new CustomEvent('enamal:update', { detail: { type, payload } }));
				window.dispatchEvent(new CustomEvent('enamal:' + type, { detail: payload }));
			}catch(e){}
		}

		if(bc){
			bc.onmessage = ev => { if(ev && ev.data) handleIncoming(ev.data); };
		}

		window.addEventListener('storage', function(e){
			if(!e || e.key !== 'enamal_update') return;
			try{ const msg = JSON.parse(e.newValue||'{}'); if(msg && msg.type) handleIncoming(msg); }catch(err){}
		});

		window.enamal.publish = function(type, payload){
			const msg = { type: type, payload: payload || {}, ts: Date.now() };
			try{
				if(bc){ bc.postMessage(msg); }
				// localStorage fallback (write then remove) to trigger storage event in other tabs
				localStorage.setItem('enamal_update', JSON.stringify(msg));
				// keep entry for a short time then remove to avoid filling storage
				setTimeout(()=>{ try{ localStorage.removeItem('enamal_update'); }catch(e){} }, 500);
			}catch(e){}
		};
	})();

	// Boot
	document.addEventListener('DOMContentLoaded', function(){
		setActiveNav();
		attachLoginHandler();
		populateSummaryTargets();
	});

})();

