(() => {
  'use strict';

  let csrfToken = '';
  let currentData = { profile: null, skills: [], projects: [], testimonials: [] };

  const $ = (id) => document.getElementById(id);

  const noBackendScreen = $('noBackendScreen');
  const loginScreen = $('loginScreen');
  const dashboardScreen = $('dashboardScreen');
  const loginError = $('loginError');
  const toastEl = $('toast');

  let toastTimer;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeImg(url) {
    const u = String(url || '').trim();
    if (/^(assets|uploads)\/[A-Za-z0-9._/-]+$/.test(u) && !u.includes('..')) return u;
    if (/^https?:\/\//i.test(u)) return u;
    return 'assets/project-portfolio.svg';
  }

  function showScreen(name) {
    noBackendScreen.classList.toggle('hidden', name !== 'noBackend');
    loginScreen.classList.toggle('hidden', name !== 'login');
    dashboardScreen.classList.toggle('hidden', name !== 'dashboard');
  }

  async function apiFetch(url, options = {}) {
    const headers = Object.assign({}, options.headers || {});
    if (csrfToken && options.method && options.method !== 'GET') {
      headers['X-CSRF-Token'] = csrfToken;
    }
    if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, Object.assign({}, options, { headers, credentials: 'same-origin' }));
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error('BACKEND_UNAVAILABLE');
    }
    if (!res.ok || json.ok === false) {
      const err = new Error(json.error || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return json;
  }

  async function uploadFile(file, kind) {
    const fd = new FormData();
    fd.append('kind', kind);
    fd.append('file', file);
    fd.append('csrf_token', csrfToken);
    const res = await apiFetch('api/admin.php?resource=upload', { method: 'POST', body: fd });
    return res.url;
  }

  /* ==================== Init & Auth ==================== */
  async function init() {
    if (location.protocol === 'file:') {
      showScreen('noBackend');
      return;
    }
    try {
      const me = await apiFetch('api/auth.php?action=me');
      csrfToken = me.csrf_token || '';
      if (me.authenticated) {
        setUserUI(me.user);
        showScreen('dashboard');
        await loadAll();
      } else {
        showScreen('login');
      }
    } catch {
      showScreen('noBackend');
    }
  }

  function setUserUI(user) {
    $('adminUserName').textContent = user.name || 'Admin';
    $('adminUserEmail').textContent = user.email || '';
    $('accName').value = user.name || '';
    $('accEmail').value = user.email || '';
  }

  $('retryBackendBtn').addEventListener('click', init);

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.classList.add('hidden');
    const btn = $('loginSubmitBtn');
    btn.disabled = true;
    try {
      const res = await apiFetch('api/auth.php?action=login', {
        method: 'POST',
        body: JSON.stringify({
          email: $('loginEmail').value.trim(),
          password: $('loginPassword').value,
        }),
      });
      csrfToken = res.csrf_token || '';
      setUserUI(res.user);
      $('loginPassword').value = '';
      showScreen('dashboard');
      await loadAll();
      showToast('Berhasil login!');
    } catch (err) {
      loginError.textContent = err.message === 'BACKEND_UNAVAILABLE'
        ? 'Backend PHP + MySQL tidak tersedia.'
        : err.message;
      loginError.classList.remove('hidden');
    } finally {
      btn.disabled = false;
    }
  });

  $('logoutBtn').addEventListener('click', async () => {
    try {
      await apiFetch('api/auth.php?action=logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    showScreen('login');
    init();
  });

  /* ==================== Tabs ==================== */
  document.querySelectorAll('#sideNav .nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#sideNav .nav-item').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      $(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  /* ==================== Load All Data ==================== */
  async function loadAll() {
    const data = await apiFetch('api/portfolio.php');
    currentData = {
      profile: data.profile || {},
      skills: Array.isArray(data.skills) ? data.skills : [],
      projects: Array.isArray(data.projects) ? data.projects : [],
      testimonials: Array.isArray(data.testimonials) ? data.testimonials : [],
    };
    renderCounts();
    fillProfileForm(currentData.profile);
    renderProjects();
    renderSkills();
    renderTestimonials();
  }

  function renderCounts() {
    $('countProjects').textContent = currentData.projects.length;
    $('countSkills').textContent = currentData.skills.length;
    $('countTestimonials').textContent = currentData.testimonials.length;
  }

  /* ==================== Projects CRUD ==================== */
  function openProjectForm(proj = null) {
    $('projectForm').classList.remove('hidden');
    $('projectFormTitle').textContent = proj ? 'Edit Proyek' : 'Tambah Proyek Baru';
    $('projId').value = proj ? proj.id : '';
    $('projTitle').value = proj ? proj.title : '';
    $('projCategory').value = proj ? proj.category : 'Web App';
    $('projDesc').value = proj ? proj.description : '';
    $('projTags').value = proj ? (proj.tags || []).join(', ') : '';
    $('projSort').value = proj ? (proj.sort_order ?? 0) : 0;
    $('projDemo').value = proj ? (proj.demo_url || '') : '';
    $('projGithub').value = proj ? (proj.github_url || '') : '';
    $('projImage').value = proj ? (proj.image || '') : 'assets/project-portfolio.svg';
    $('projFeatured').checked = proj ? Boolean(proj.is_featured) : true;
    updateProjectPreview($('projImage').value);
    $('projectForm').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function updateProjectPreview(url) {
    const wrap = $('projPreviewWrap');
    if (url && url.trim()) {
      $('projPreviewImg').src = safeImg(url);
      wrap.classList.remove('hidden');
    } else {
      wrap.classList.add('hidden');
    }
  }

  $('projImage').addEventListener('input', (e) => updateProjectPreview(e.target.value));
  $('newProjectBtn').addEventListener('click', () => openProjectForm(null));
  $('cancelProjectBtn').addEventListener('click', () => $('projectForm').classList.add('hidden'));

  $('projImageFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      showToast('Mengunggah gambar...');
      const url = await uploadFile(file, 'image');
      $('projImage').value = url;
      updateProjectPreview(url);
      showToast('Gambar berhasil diunggah!');
    } catch (err) {
      showToast('Gagal upload: ' + err.message);
    } finally {
      e.target.value = '';
    }
  });

  $('projectForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('projId').value;
    const payload = {
      id: id ? Number(id) : undefined,
      title: $('projTitle').value.trim(),
      category: $('projCategory').value.trim(),
      description: $('projDesc').value.trim(),
      tags: $('projTags').value.trim(),
      sort_order: Number($('projSort').value || 0),
      demo_url: $('projDemo').value.trim(),
      github_url: $('projGithub').value.trim(),
      image_url: $('projImage').value.trim(),
      is_featured: $('projFeatured').checked,
    };
    try {
      await apiFetch('api/admin.php?resource=projects', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      $('projectForm').classList.add('hidden');
      await loadAll();
      showToast(id ? 'Proyek berhasil diperbarui!' : 'Proyek baru berhasil ditambahkan!');
    } catch (err) {
      showToast('Error: ' + err.message);
    }
  });

  function renderProjects() {
    const list = $('projectsList');
    if (!currentData.projects.length) {
      list.innerHTML = '<div class="empty-state">Belum ada proyek. Klik <strong>+ Tambah Proyek</strong> untuk memulai.</div>';
      return;
    }
    list.innerHTML = currentData.projects
      .map(
        (p) => `
        <article class="item-card">
          <img class="item-thumb" src="${esc(safeImg(p.image))}" alt="${esc(p.title)}" />
          <div class="item-body">
            <div class="item-meta-row">
              <span class="pill">${esc(p.category)}</span>
              ${p.is_featured ? '<span class="pill pill-green">Featured</span>' : ''}
            </div>
            <h4>${esc(p.title)}</h4>
            <p>${esc(p.description.length > 110 ? p.description.slice(0, 110) + '...' : p.description)}</p>
            <div class="item-tags">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
          </div>
          <div class="item-actions">
            <button type="button" class="btn btn-outline btn-sm" data-edit-proj="${esc(p.id)}">Edit</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-del-proj="${esc(p.id)}">Hapus</button>
          </div>
        </article>`
      )
      .join('');

    list.querySelectorAll('[data-edit-proj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const proj = currentData.projects.find((x) => String(x.id) === btn.dataset.editProj);
        if (proj) openProjectForm(proj);
      });
    });

    list.querySelectorAll('[data-del-proj]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Yakin ingin menghapus proyek ini?')) return;
        try {
          await apiFetch(`api/admin.php?resource=projects&id=${encodeURIComponent(btn.dataset.delProj)}`, { method: 'DELETE' });
          await loadAll();
          showToast('Proyek dihapus.');
        } catch (err) {
          showToast('Error: ' + err.message);
        }
      });
    });
  }

  /* ==================== Profile ==================== */
  function fillProfileForm(p) {
    $('profFullName').value = p.full_name || '';
    $('profRole').value = p.role || '';
    $('profBadge').value = p.hero_badge || "Hello, I'm";
    $('profExp').value = p.experience || '';
    $('profHeroDesc').value = p.hero_desc || '';
    $('profAboutTitle').value = p.about_title || '';
    $('profAboutText').value = p.about_text || '';
    $('profLocation').value = p.location || '';
    $('profEmail').value = p.email || '';
    $('profWhatsapp').value = p.whatsapp || '';
    $('profGithub').value = p.github_url || '';
    $('profLinkedin').value = p.linkedin_url || '';
    $('profInstagram').value = p.instagram_url || '';
    $('profYoutube').value = p.youtube_url || '';
    $('profHeroImage').value = p.hero_image || 'assets/hero-portrait.png';
    $('profCvUrl').value = p.cv_url || 'assets/CV-Agung-Wibisono.pdf';
  }

  $('profHeroFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      showToast('Mengunggah foto hero...');
      const url = await uploadFile(file, 'image');
      $('profHeroImage').value = url;
      showToast('Foto hero siap! Klik Simpan Profil.');
    } catch (err) {
      showToast('Gagal upload: ' + err.message);
    } finally {
      e.target.value = '';
    }
  });

  $('profCvFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      showToast('Mengunggah CV PDF...');
      const url = await uploadFile(file, 'cv');
      $('profCvUrl').value = url;
      showToast('CV PDF siap! Klik Simpan Profil.');
    } catch (err) {
      showToast('Gagal upload: ' + err.message);
    } finally {
      e.target.value = '';
    }
  });

  $('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      full_name: $('profFullName').value.trim(),
      role: $('profRole').value.trim(),
      hero_badge: $('profBadge').value.trim(),
      experience: $('profExp').value.trim(),
      hero_desc: $('profHeroDesc').value.trim(),
      about_title: $('profAboutTitle').value.trim(),
      about_text: $('profAboutText').value.trim(),
      about_image: currentData.profile.about_image || 'assets/workspace.jpg',
      location: $('profLocation').value.trim(),
      email: $('profEmail').value.trim(),
      whatsapp: $('profWhatsapp').value.trim(),
      github_url: $('profGithub').value.trim(),
      linkedin_url: $('profLinkedin').value.trim(),
      instagram_url: $('profInstagram').value.trim(),
      youtube_url: $('profYoutube').value.trim(),
      hero_image: $('profHeroImage').value.trim(),
      cv_url: $('profCvUrl').value.trim(),
    };
    try {
      await apiFetch('api/admin.php?resource=profile', { method: 'PUT', body: JSON.stringify(payload) });
      await loadAll();
      showToast('Profil & About Me berhasil disimpan!');
    } catch (err) {
      showToast('Error: ' + err.message);
    }
  });

  /* ==================== Skills CRUD ==================== */
  const ICON_KEYWORDS = [
    ['html', 'html5'], ['css', 'css3'], ['tailwind', 'tailwind'], ['bootstrap', 'bootstrap'],
    ['typescript', 'typescript'], ['javascript', 'javascript'], ['js', 'javascript'],
    ['next', 'nextjs'], ['react', 'react'], ['laravel', 'laravel'], ['mysql', 'mysql'],
    ['sql', 'mysql'], ['php', 'php'], ['node', 'nodejs'], ['python', 'python'],
    ['kotlin', 'kotlin'], ['android', 'android'], ['flutter', 'flutter'],
    ['wordpress', 'wordpress'], ['figma', 'figma'], ['git', 'git']
  ];

  function getSkillIconSvg(key) {
    const map = window.SKILL_ICONS || {};
    return map[key] || map.code || '';
  }

  function updateSkillIconPreview() {
    const box = $('skillIconPreview');
    if (box) box.innerHTML = getSkillIconSvg($('skillIcon').value);
  }

  function openSkillForm(skill = null) {
    $('skillForm').classList.remove('hidden');
    $('skillFormTitle').textContent = skill ? 'Edit Skill' : 'Tambah Skill Baru';
    $('skillId').value = skill ? skill.id : '';
    $('skillName').value = skill ? skill.name : '';
    $('skillIcon').value = skill ? skill.icon_key : 'code';
    $('skillLevel').value = skill ? (skill.level || '') : '';
    $('skillSort').value = skill ? (skill.sort_order ?? 0) : 0;
    updateSkillIconPreview();
  }

  $('skillIcon').addEventListener('change', updateSkillIconPreview);
  $('skillName').addEventListener('input', (e) => {
    if ($('skillId').value) return; // jangan timpa saat edit
    const val = e.target.value.toLowerCase();
    for (const [kw, key] of ICON_KEYWORDS) {
      if (val.includes(kw)) {
        $('skillIcon').value = key;
        updateSkillIconPreview();
        return;
      }
    }
  });

  $('newSkillBtn').addEventListener('click', () => openSkillForm(null));
  $('cancelSkillBtn').addEventListener('click', () => $('skillForm').classList.add('hidden'));

  $('skillForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('skillId').value;
    const payload = {
      id: id ? Number(id) : undefined,
      name: $('skillName').value.trim(),
      icon_key: $('skillIcon').value,
      level: $('skillLevel').value.trim(),
      sort_order: Number($('skillSort').value || 0),
    };
    try {
      await apiFetch('api/admin.php?resource=skills', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      $('skillForm').classList.add('hidden');
      await loadAll();
      showToast(id ? 'Skill diperbarui!' : 'Skill ditambahkan!');
    } catch (err) {
      showToast('Error: ' + err.message);
    }
  });

  function renderSkills() {
    const list = $('skillsList');
    if (!currentData.skills.length) {
      list.innerHTML = '<div class="empty-state">Belum ada skill.</div>';
      return;
    }
    list.innerHTML = currentData.skills
      .map(
        (s) => `
        <div class="skill-admin-card">
          <div class="skill-admin-top">
            <div class="skill-icon-badge">${getSkillIconSvg(s.icon_key)}</div>
            <div>
              <strong>${esc(s.name)}</strong>
              <div class="muted" style="font-size:11.5px;">${esc(s.level || s.icon_key)}</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-outline btn-sm" style="flex:1" data-edit-skill="${esc(s.id)}">Edit</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-del-skill="${esc(s.id)}">Hapus</button>
          </div>
        </div>`
      )
      .join('');

    list.querySelectorAll('[data-edit-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = currentData.skills.find((x) => String(x.id) === btn.dataset.editSkill);
        if (s) openSkillForm(s);
      });
    });

    list.querySelectorAll('[data-del-skill]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Hapus skill ini?')) return;
        try {
          await apiFetch(`api/admin.php?resource=skills&id=${encodeURIComponent(btn.dataset.delSkill)}`, { method: 'DELETE' });
          await loadAll();
          showToast('Skill dihapus.');
        } catch (err) {
          showToast('Error: ' + err.message);
        }
      });
    });
  }

  /* ==================== Testimonials CRUD ==================== */
  function openTestiForm(t = null) {
    $('testiForm').classList.remove('hidden');
    $('testiFormTitle').textContent = t ? 'Edit Testimoni' : 'Tambah Testimoni Baru';
    $('testiId').value = t ? t.id : '';
    $('testiName').value = t ? t.client_name : '';
    $('testiRole').value = t ? (t.client_role || '') : '';
    $('testiInitials').value = t ? (t.initials || '') : '';
    $('testiAvatar').value = t ? (t.avatar_style || 'default') : 'default';
    $('testiRating').value = t ? (t.rating || 5) : 5;
    $('testiQuote').value = t ? t.quote : '';
    $('testiSort').value = t ? (t.sort_order ?? 0) : 0;
  }

  $('newTestiBtn').addEventListener('click', () => openTestiForm(null));
  $('cancelTestiBtn').addEventListener('click', () => $('testiForm').classList.add('hidden'));

  $('testiForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('testiId').value;
    const payload = {
      id: id ? Number(id) : undefined,
      client_name: $('testiName').value.trim(),
      client_role: $('testiRole').value.trim(),
      initials: $('testiInitials').value.trim(),
      avatar_style: $('testiAvatar').value,
      rating: Number($('testiRating').value || 5),
      quote: $('testiQuote').value.trim(),
      sort_order: Number($('testiSort').value || 0),
    };
    try {
      await apiFetch('api/admin.php?resource=testimonials', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      $('testiForm').classList.add('hidden');
      await loadAll();
      showToast(id ? 'Testimoni diperbarui!' : 'Testimoni ditambahkan!');
    } catch (err) {
      showToast('Error: ' + err.message);
    }
  });

  function renderTestimonials() {
    const list = $('testimonialsList');
    if (!currentData.testimonials.length) {
      list.innerHTML = '<div class="empty-state">Belum ada testimoni.</div>';
      return;
    }
    list.innerHTML = currentData.testimonials
      .map(
        (t) => `
        <article class="item-card">
          <div class="item-body">
            <div class="item-meta-row">
              <span style="color:#fbbf24;letter-spacing:1px;">${'★'.repeat(Math.max(1, Math.min(5, Number(t.rating || 5))))}</span>
              <span class="pill">${esc(t.initials)}</span>
            </div>
            <h4>${esc(t.client_name)}</h4>
            <div class="muted" style="font-size:12px;">${esc(t.client_role)}</div>
            <p>"${esc(t.quote)}"</p>
          </div>
          <div class="item-actions">
            <button type="button" class="btn btn-outline btn-sm" data-edit-testi="${esc(t.id)}">Edit</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-del-testi="${esc(t.id)}">Hapus</button>
          </div>
        </article>`
      )
      .join('');

    list.querySelectorAll('[data-edit-testi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = currentData.testimonials.find((x) => String(x.id) === btn.dataset.editTesti);
        if (t) openTestiForm(t);
      });
    });

    list.querySelectorAll('[data-del-testi]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Hapus testimoni ini?')) return;
        try {
          await apiFetch(`api/admin.php?resource=testimonials&id=${encodeURIComponent(btn.dataset.delTesti)}`, { method: 'DELETE' });
          await loadAll();
          showToast('Testimoni dihapus.');
        } catch (err) {
          showToast('Error: ' + err.message);
        }
      });
    });
  }

  /* ==================== Account ==================== */
  $('accountForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('api/auth.php?action=change_account', {
        method: 'POST',
        body: JSON.stringify({
          new_name: $('accName').value.trim(),
          new_email: $('accEmail').value.trim(),
          new_password: $('accNewPass').value,
          current_password: $('accCurrentPass').value,
        }),
      });
      setUserUI(res.user);
      $('accNewPass').value = '';
      $('accCurrentPass').value = '';
      showToast('Akun admin berhasil diperbarui!');
    } catch (err) {
      showToast('Error: ' + err.message);
    }
  });

  init();
})();
