const PROJECTS = [
  {
    id: 'dashboard',
    category: 'Web App',
    title: 'Business Dashboard Web App',
    description:
      'Aplikasi dashboard analitik SaaS modern untuk memantau KPI bisnis, arus pendapatan, statistik pengguna, dan laporan real-time dengan tampilan bersih serta responsif.',
    image: 'assets/project-dashboard.svg',
    tags: ['React', 'Next.js', 'Tailwind CSS', 'Chart.js']
  },
  {
    id: 'ecommerce',
    category: 'E-Commerce',
    title: 'E-Commerce Website',
    description:
      'Platform toko online dengan katalog produk interaktif, keranjang belanja cepat, filter kategori, dan alur checkout yang dioptimalkan untuk perangkat mobile.',
    image: 'assets/project-ecommerce.svg',
    tags: ['Next.js', 'Tailwind CSS', 'Stripe', 'REST API']
  },
  {
    id: 'portfolio',
    category: 'Website',
    title: 'Portfolio Website',
    description:
      'Website portofolio personal bertema dark mode futuristik dengan tipografi tegas, efek glassmorphism, animasi halus, serta performa skor Lighthouse optimal.',
    image: 'assets/project-portfolio.svg',
    tags: ['HTML5', 'CSS3', 'JavaScript', 'Responsive UI']
  }
];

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
  const project = PROJECTS.find((p) => p.id === projectId);
  if (!project) return;

  modalImg.src = project.image;
  modalImg.alt = `${project.title} preview`;
  modalCategory.textContent = project.category;
  modalTitle.textContent = project.title;
  modalDesc.textContent = project.description;
  modalTags.innerHTML = project.tags.map((t) => `<span class="tag">${t}</span>`).join('');

  projectModal.classList.add('open');
  projectModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

document.querySelectorAll('.project-card').forEach((card) => {
  const id = card.dataset.projectId;
  card.addEventListener('click', () => openProjectDetail(id));
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openProjectDetail(id);
    }
  });
});

closeProjectModal.addEventListener('click', () => closeModal(projectModal));
modalCloseBtn.addEventListener('click', () => closeModal(projectModal));
modalContactBtn.addEventListener('click', () => closeModal(projectModal));

projectModal.addEventListener('click', (e) => {
  if (e.target === projectModal) closeModal(projectModal);
});

/* ==================== All Projects Archive Modal ==================== */
function renderArchive(filter = 'all') {
  const list = filter === 'all' ? PROJECTS : PROJECTS.filter((p) => p.category === filter);
  archiveGrid.innerHTML = list
    .map(
      (project) => `
      <article class="project-card" data-archive-id="${project.id}" tabindex="0" role="button">
        <div class="project-thumb">
          <img src="${project.image}" alt="${project.title} preview" />
        </div>
        <div class="project-info">
          <h3>${project.title}</h3>
        </div>
      </article>
    `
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
  renderArchive('all');
  projectFilters.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === 'all');
  });
  allProjectsModal.classList.add('open');
  allProjectsModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
});

closeAllProjectsModal.addEventListener('click', () => closeModal(allProjectsModal));
allProjectsModal.addEventListener('click', (e) => {
  if (e.target === allProjectsModal) closeModal(allProjectsModal);
});

projectFilters.querySelectorAll('.filter-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    projectFilters.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderArchive(btn.dataset.filter);
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (projectModal.classList.contains('open')) closeModal(projectModal);
    if (allProjectsModal.classList.contains('open')) closeModal(allProjectsModal);
  }
});

/* ==================== Download CV ==================== */
downloadCvBtn.addEventListener('click', () => {
  const cvContent = `AGUNG WIBISONO
Web Developer | Jakarta, Indonesia
Email: ujangggg27@gmail.com
WhatsApp: 085706072663
Experience: 2+ Years

RINGKASAN
Saya adalah seorang pengembang web yang bersemangat dalam mempelajari teknologi baru, membangun solusi digital yang inovatif, dan terus berkembang di dunia teknologi.

PENDIDIKAN
Bachelor of Computer Science
Universitas Teknologi Indonesia

KEAHLIAN TEKNIS
- HTML5, CSS3, JavaScript
- React, Next.js, Tailwind CSS
- Responsive Web Design & Performance Optimization

PROYEK UNGGULAN
1. Business Dashboard Web App (React, Next.js, Tailwind CSS)
2. E-Commerce Website (Next.js, Tailwind CSS, Stripe)
3. Portfolio Website (HTML5, CSS3, JavaScript)
`;
  const blob = new Blob([cvContent], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'CV-Agung-Wibisono.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('CV-Agung-Wibisono.txt berhasil diunduh.');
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
  const mailBody = encodeURIComponent(`Halo Agung Wibisono,\n\nNama: ${name}\nEmail: ${email}\n\n${message}`);
  window.location.href = `mailto:ujangggg27@gmail.com?subject=${mailSubject}&body=${mailBody}`;

  contactForm.reset();
  showToast('Membuka aplikasi email untuk mengirim pesan ke ujangggg27@gmail.com.');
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
