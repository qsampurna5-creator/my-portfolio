let PROJECTS = [
  {
    id: 'dashboard',
    category: 'Web App',
    title: 'Business Dashboard Web App',
    description:
      'Aplikasi dashboard analitik SaaS modern untuk memantau KPI bisnis, arus pendapatan, statistik pengguna, dan laporan real-time dengan tampilan bersih serta responsif.',
    image: 'assets/project-dashboard.svg',
    tags: ['React', 'Next.js', 'Tailwind CSS', 'Chart.js'],
    demo_url: '',
    github_url: '',
    is_featured: true
  },
  {
    id: 'ecommerce',
    category: 'E-Commerce',
    title: 'E-Commerce Website',
    description:
      'Platform toko online dengan katalog produk interaktif, keranjang belanja cepat, filter kategori, dan alur checkout yang dioptimalkan untuk perangkat mobile.',
    image: 'assets/project-ecommerce.svg',
    tags: ['Next.js', 'Tailwind CSS', 'Stripe', 'REST API'],
    demo_url: '',
    github_url: '',
    is_featured: true
  },
  {
    id: 'portfolio',
    category: 'Website',
    title: 'Portfolio Website',
    description:
      'Website portofolio personal bertema dark mode futuristik dengan tipografi tegas, efek glassmorphism, animasi halus, serta performa skor Lighthouse optimal.',
    image: 'assets/project-portfolio.svg',
    tags: ['HTML5', 'CSS3', 'JavaScript', 'Responsive UI'],
    demo_url: 'https://qsampurna5-creator.github.io/my-portfolio/',
    github_url: 'https://github.com/qsampurna5-creator/my-portfolio',
    is_featured: true
  }
];

let CURRENT_CV_URL = 'assets/CV-Agung-Wibisono.pdf';
let CURRENT_EMAIL = 'ujangggg27@gmail.com';
let CURRENT_NAME = 'Agung Wibisono';

/* ==================== Helpers ==================== */
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url, allowRelative = false) {
  const u = String(url || '').trim();
  if (!u) return '';
  if (allowRelative && /^(assets|uploads)\/[A-Za-z0-9._/-]+$/.test(u) && !u.includes('..')) return u;
  if (/^(https?:\/\/|mailto:)/i.test(u)) return u;
  return '';
}

function normalizeWa(phone) {
  const digits = String(phone || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  return digits;
}

const SKILL_ICONS = window.SKILL_ICONS || {};

/* ==================== Elements ==================== */
const navbar = document.getElementById('navbar');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const mobileDrawer = document.getElementById('mobileDrawer');
const navLinks = Array.from(document.querySelectorAll('.nav-link'));
const mobileLinks = Array.from(document.querySelectorAll('.mobile-link'));
const sections = Array.from(document.querySelectorAll('section[id], div[id="about"]'));

const projectModal = document.getElementById('projectModal');
const closeProjectModal = document.getElementById('closeProjectModal');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const modalContactBtn = document.getElementById('modalContactBtn');
const modalDemoBtn = document.getElementById('modalDemoBtn');
const modalGithubBtn = document.getElementById('modalGithubBtn');
const modalImg = document.getElementById('modalImg');
const modalCategory = document.getElementById('modalCategory');
const modalTitle = document.getElementById('modalTitle');
const modalDesc = document.getElementById('modalDesc');
const modalTags = document.getElementById('modalTags');

const allProjectsModal = document.getElementById('allProjectsModal');
const viewAllProjectsBtn = document.getElementById('viewAllProjectsBtn');
const closeAllProjectsModal = document.getElementById('closeAllProjectsModal');
const archiveGrid = document.getElementById('archiveGrid');
const projectFilters = document.getElementById('projectFilters');

const downloadCvBtn = document.getElementById('downloadCvBtn');
const contactForm = document.getElementById('contactForm');
const toast = document.getElementById('toast');

let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}

/* ==================== Navbar Scroll & Active Spy ==================== */
function handleScroll() {
  if (window.scrollY > 24) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }

  let currentId = 'home';
  const offset = window.scrollY + 180;

  sections.forEach((sec) => {
    if (offset >= sec.offsetTop) {
      currentId = sec.id;
    }
  });

  navLinks.forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === `#${currentId}`);
  });
  mobileLinks.forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === `#${currentId}`);
  });
}

window.addEventListener('scroll', handleScroll, { passive: true });
handleScroll();

/* ==================== Mobile Drawer ==================== */
mobileMenuBtn.addEventListener('click', () => {
  const isOpen = mobileDrawer.classList.toggle('open');
  mobileMenuBtn.classList.toggle('open', isOpen);
  mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
});

mobileDrawer.querySelectorAll('a').forEach((a) => {
  a.addEventListener('click', () => {
    mobileDrawer.classList.remove('open');
    mobileMenuBtn.classList.remove('open');
    mobileMenuBtn.setAttribute('aria-expanded', 'false');
  });
});

/* ==================== Project Detail Modal ==================== */
function openProjectDetail(projectId) {
  const project = PROJECTS.find((p) => String(p.id) === String(projectId));
  if (!project) return;

  modalImg.src = safeUrl(project.image, true) || 'assets/project-portfolio.svg';
  modalImg.alt = `${project.title} preview`;
  modalCategory.textContent = project.category;
  modalTitle.textContent = project.title;
  modalDesc.textContent = project.description;
  modalTags.innerHTML = (project.tags || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('');

  const demo = safeUrl(project.demo_url);
  if (modalDemoBtn) {
    if (demo) {
      modalDemoBtn.href = demo;
      modalDemoBtn.style.display = 'inline-flex';
    } else {
      modalDemoBtn.style.display = 'none';
    }
  }

  const gh = safeUrl(project.github_url);
  if (modalGithubBtn) {
    if (gh) {
      modalGithubBtn.href = gh;
      modalGithubBtn.style.display = 'inline-flex';
    } else {
      modalGithubBtn.style.display = 'none';
    }
  }

  projectModal.classList.add('open');
  projectModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function bindProjectCards(container) {
  container.querySelectorAll('.project-card').forEach((card) => {
    const id = card.dataset.projectId;
    card.addEventListener('click', () => openProjectDetail(id));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openProjectDetail(id);
      }
    });
  });
}

bindProjectCards(document);

closeProjectModal.addEventListener('click', () => closeModal(projectModal));
modalCloseBtn.addEventListener('click', () => closeModal(projectModal));
modalContactBtn.addEventListener('click', () => closeModal(projectModal));

projectModal.addEventListener('click', (e) => {
  if (e.target === projectModal) closeModal(projectModal);
});

/* ==================== All Projects Archive Modal ==================== */
function renderFilterPills() {
  const categories = Array.from(new Set(PROJECTS.map((p) => p.category).filter(Boolean)));
  projectFilters.innerHTML = [
    `<button type="button" class="filter-pill active" data-filter="all">All</button>`,
    ...categories.map(
      (cat) => `<button type="button" class="filter-pill" data-filter="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
    )
  ].join('');

  projectFilters.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      projectFilters.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderArchive(btn.dataset.filter);
    });
  });
}

function renderArchive(filter = 'all') {
  const list = filter === 'all' ? PROJECTS : PROJECTS.filter((p) => p.category === filter);
  archiveGrid.innerHTML = list
    .map(
      (project) => `
      <article class="project-card" data-archive-id="${escapeHtml(project.id)}" tabindex="0" role="button">
        <div class="project-thumb">
          <img src="${escapeHtml(safeUrl(project.image, true) || 'assets/project-portfolio.svg')}" alt="${escapeHtml(project.title)} preview" />
        </div>
        <div class="project-info">
          <h3>${escapeHtml(project.title)}</h3>
        </div>
      </article>`
    )
    .join('');

  archiveGrid.querySelectorAll('.project-card').forEach((card) => {
    card.addEventListener('click', () => {
      closeModal(allProjectsModal);
      openProjectDetail(card.dataset.archiveId);
    });
  });
}

viewAllProjectsBtn.addEventListener('click', () => {
  renderFilterPills();
  renderArchive('all');
  allProjectsModal.classList.add('open');
  allProjectsModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
});

closeAllProjectsModal.addEventListener('click', () => closeModal(allProjectsModal));
allProjectsModal.addEventListener('click', (e) => {
  if (e.target === allProjectsModal) closeModal(allProjectsModal);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (projectModal.classList.contains('open')) closeModal(projectModal);
    if (allProjectsModal.classList.contains('open')) closeModal(allProjectsModal);
  }
});

/* ==================== Download CV ==================== */
downloadCvBtn.addEventListener('click', () => {
  const url = safeUrl(CURRENT_CV_URL, true) || 'assets/CV-Agung-Wibisono.pdf';
  const fileName = url.split('/').pop() || 'CV-Agung-Wibisono.pdf';
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast(`${fileName} berhasil diunduh.`);
});

/* ==================== Contact Form ==================== */
contactForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(contactForm);
  const name = String(data.get('name') || '').trim();
  const email = String(data.get('email') || '').trim();
  const subject = String(data.get('subject') || '').trim();
  const message = String(data.get('message') || '').trim();

  if (!name || !email || !subject || !message) {
    showToast('Mohon lengkapi semua kolom formulir terlebih dahulu.');
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast('Mohon masukkan alamat email yang valid.');
    return;
  }

  const mailSubject = encodeURIComponent(`[Portfolio] ${subject}`);
  const mailBody = encodeURIComponent(`Halo ${CURRENT_NAME},\n\nNama: ${name}\nEmail: ${email}\n\n${message}`);
  window.location.href = `mailto:${CURRENT_EMAIL}?subject=${mailSubject}&body=${mailBody}`;

  contactForm.reset();
  showToast(`Membuka aplikasi email untuk mengirim pesan ke ${CURRENT_EMAIL}.`);
});

/* ==================== Scroll Reveal ==================== */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.14 }
);

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

/* ==================== Dynamic MySQL Hydration (PHP API) ==================== */
function renderSkillsFromApi(skills) {
  const grid = document.querySelector('.skills-grid');
  if (!grid || !Array.isArray(skills) || !skills.length) return;
  grid.innerHTML = skills
    .map((s) => {
      const icon = SKILL_ICONS[s.icon_key] || SKILL_ICONS.code;
      return `
        <div class="skill-card" data-skill="${escapeHtml(s.name)}" title="${escapeHtml(s.level || s.name)}">
          <div class="skill-icon">${icon}</div>
          <span>${escapeHtml(s.name)}</span>
        </div>`;
    })
    .join('');
}

function renderProjectsFromApi(projects) {
  const grid = document.querySelector('.projects-grid');
  if (!grid || !Array.isArray(projects)) return;
  const featured = projects.filter((p) => p.is_featured);
  const display = featured.length ? featured : projects.slice(0, 3);
  grid.innerHTML = display
    .map(
      (p) => `
      <article class="project-card" data-project-id="${escapeHtml(p.id)}" tabindex="0" role="button" aria-label="Open ${escapeHtml(p.title)} details">
        <div class="project-thumb">
          <img src="${escapeHtml(safeUrl(p.image, true) || 'assets/project-portfolio.svg')}" alt="${escapeHtml(p.title)} preview" loading="lazy" />
        </div>
        <div class="project-info">
          <h3>${escapeHtml(p.title)}</h3>
        </div>
      </article>`
    )
    .join('');
  bindProjectCards(grid);
}

function renderTestimonialsFromApi(testimonials) {
  const grid = document.querySelector('.testimonials-grid');
  if (!grid || !Array.isArray(testimonials) || !testimonials.length) return;
  grid.innerHTML = testimonials
    .map((t) => {
      const avClass = t.avatar_style === 'cyan' ? 'avatar-cyan' : t.avatar_style === 'violet' ? 'avatar-violet' : '';
      const stars = '★'.repeat(Math.max(1, Math.min(5, Number(t.rating || 5))));
      return `
        <article class="testimonial-card reveal visible">
          <div class="stars" aria-label="${Number(t.rating || 5)} out of 5 stars">${stars}</div>
          <p class="quote">"${escapeHtml(t.quote)}"</p>
          <div class="client">
            <div class="client-avatar ${avClass}">${escapeHtml(t.initials || 'CL')}</div>
            <div>
              <strong>${escapeHtml(t.client_name)}</strong>
              <span>${escapeHtml(t.client_role || '')}</span>
            </div>
          </div>
        </article>`;
    })
    .join('');
}

function applyProfileFromApi(p) {
  if (!p) return;
  CURRENT_NAME = p.full_name || CURRENT_NAME;
  CURRENT_EMAIL = p.email || CURRENT_EMAIL;
  CURRENT_CV_URL = p.cv_url || CURRENT_CV_URL;

  document.title = `${CURRENT_NAME} — ${p.role || 'Web Developer'} Portfolio`;

  document.querySelectorAll('.brand-name').forEach((el) => (el.textContent = CURRENT_NAME));
  const brandRole = document.querySelector('.brand-role');
  if (brandRole && p.role) brandRole.textContent = p.role;

  const badge = document.querySelector('.status-badge span:last-child');
  if (badge && p.hero_badge) badge.textContent = p.hero_badge;

  const heroName = document.querySelector('.hero-name');
  if (heroName) heroName.textContent = CURRENT_NAME;

  const heroRole = document.querySelector('.hero-role');
  if (heroRole && p.role) heroRole.textContent = p.role;

  const heroDesc = document.querySelector('.hero-desc');
  if (heroDesc && p.hero_desc) heroDesc.textContent = p.hero_desc;

  const heroImg = document.querySelector('.hero-portrait');
  if (heroImg && safeUrl(p.hero_image, true)) {
    heroImg.src = safeUrl(p.hero_image, true);
    heroImg.alt = `${CURRENT_NAME} - ${p.role || 'Web Developer'}`;
  }

  const aboutTitle = document.querySelector('.about-title');
  if (aboutTitle && p.about_title) aboutTitle.textContent = p.about_title;

  const aboutText = document.querySelector('.about-text');
  if (aboutText && p.about_text) aboutText.textContent = p.about_text;

  const aboutImg = document.querySelector('.about-media img');
  if (aboutImg && safeUrl(p.about_image, true)) aboutImg.src = safeUrl(p.about_image, true);

  const detailItems = document.querySelectorAll('.about-details .detail-text');
  if (detailItems[0] && p.location) detailItems[0].textContent = p.location;
  if (detailItems[1] && p.email) {
    detailItems[1].textContent = p.email;
    detailItems[1].setAttribute('href', `mailto:${p.email}`);
  }
  if (detailItems[2] && p.experience) detailItems[2].textContent = p.experience;

  const footerCopy = document.querySelector('.footer-brand p');
  if (footerCopy) footerCopy.textContent = `© 2027 ${CURRENT_NAME}. All rights reserved.`;

  const waDigits = normalizeWa(p.whatsapp);
  const socialRow = document.querySelector('.social-row');
  if (socialRow) {
    const ghLink = socialRow.querySelector('[aria-label="GitHub"]');
    if (ghLink && safeUrl(p.github_url)) ghLink.href = safeUrl(p.github_url);
    const liLink = socialRow.querySelector('[aria-label="LinkedIn"]');
    if (liLink && safeUrl(p.linkedin_url)) liLink.href = safeUrl(p.linkedin_url);
    const ytLink = socialRow.querySelector('[aria-label="YouTube"]');
    if (ytLink && safeUrl(p.youtube_url)) ytLink.href = safeUrl(p.youtube_url);
    const emLink = socialRow.querySelector('[aria-label="Email"]');
    if (emLink && p.email) emLink.href = `mailto:${p.email}`;
    const waLink = socialRow.querySelector('[aria-label="WhatsApp"]');
    if (waLink && waDigits) waLink.href = `https://wa.me/${waDigits}`;
  }

  const contactMeta = document.querySelectorAll('.contact-meta .contact-meta-item');
  if (contactMeta[0] && p.email) {
    contactMeta[0].setAttribute('href', `mailto:${p.email}`);
    const strong = contactMeta[0].querySelector('strong');
    if (strong) strong.textContent = p.email;
  }
  if (contactMeta[1] && waDigits) {
    contactMeta[1].setAttribute('href', `https://wa.me/${waDigits}`);
    const strong = contactMeta[1].querySelector('strong');
    if (strong) strong.textContent = p.whatsapp;
  }
  if (contactMeta[2] && p.location) {
    const strong = contactMeta[2].querySelector('strong');
    if (strong) strong.textContent = p.location;
  }
}

async function hydrateFromApi() {
  if (location.protocol === 'file:') return;
  try {
    const res = await fetch('api/portfolio.php', { cache: 'no-store' });
    if (!res.ok) return;
    const text = await res.text();
    const data = JSON.parse(text);
    if (!data || !data.ok) return;

    if (Array.isArray(data.projects)) {
      PROJECTS = data.projects;
      renderProjectsFromApi(PROJECTS);
    }
    if (data.profile) applyProfileFromApi(data.profile);
    if (Array.isArray(data.skills)) renderSkillsFromApi(data.skills);
    if (Array.isArray(data.testimonials)) renderTestimonialsFromApi(data.testimonials);
  } catch {
    // Graceful fallback: static HTML & default PROJECTS remain active (e.g. on GitHub Pages)
  }
}

hydrateFromApi();
