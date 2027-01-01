<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

// Installer idempoten: membuat database, tabel, dan seed data awal.
// Aman dijalankan ulang (tidak menimpa data yang sudah ada).
// Untuk membuat akun admin pertama kali saat tabel `users` kosong, kirim JSON POST:
//   { "email": "admin@domain.com", "password": "password-minimal-8-karakter", "name": "Nama Admin" }
// atau jalankan dari CLI:
//   php api/install.php admin@domain.com PasswordKuat123!

try {
    // 1. Buat database jika belum ada
    $pdoRoot = getPdo(false);
    $pdoRoot->exec(sprintf(
        'CREATE DATABASE IF NOT EXISTS `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
        str_replace('`', '', DB_NAME)
    ));

    // 2. Koneksi ke database
    $pdo = getPdo(true);

    // 3. Buat tabel
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `users` (
          `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          `email` VARCHAR(190) NOT NULL UNIQUE,
          `password_hash` VARCHAR(255) NOT NULL,
          `name` VARCHAR(120) NOT NULL DEFAULT 'Admin',
          `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `profile` (
          `id` TINYINT UNSIGNED PRIMARY KEY,
          `full_name` VARCHAR(120) NOT NULL,
          `role` VARCHAR(120) NOT NULL,
          `hero_badge` VARCHAR(80) NOT NULL DEFAULT 'Hello, I''m',
          `hero_desc` TEXT NOT NULL,
          `hero_image` VARCHAR(255) NOT NULL DEFAULT 'assets/hero-portrait.png',
          `about_title` VARCHAR(180) NOT NULL,
          `about_text` TEXT NOT NULL,
          `about_image` VARCHAR(255) NOT NULL DEFAULT 'assets/workspace.jpg',
          `location` VARCHAR(120) NOT NULL,
          `experience` VARCHAR(120) NOT NULL,
          `email` VARCHAR(190) NOT NULL,
          `whatsapp` VARCHAR(40) NOT NULL DEFAULT '',
          `github_url` VARCHAR(255) NOT NULL DEFAULT '',
          `linkedin_url` VARCHAR(255) NOT NULL DEFAULT '',
          `instagram_url` VARCHAR(255) NOT NULL DEFAULT '',
          `youtube_url` VARCHAR(255) NOT NULL DEFAULT '',
          `cv_url` VARCHAR(255) NOT NULL DEFAULT 'assets/CV-Agung-Wibisono.pdf',
          `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `skills` (
          `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          `name` VARCHAR(80) NOT NULL,
          `icon_key` VARCHAR(40) NOT NULL DEFAULT 'code',
          `level` VARCHAR(40) NOT NULL DEFAULT '',
          `sort_order` INT NOT NULL DEFAULT 0,
          `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `projects` (
          `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          `title` VARCHAR(160) NOT NULL,
          `category` VARCHAR(60) NOT NULL,
          `description` TEXT NOT NULL,
          `image_url` VARCHAR(255) NOT NULL,
          `tags` VARCHAR(255) NOT NULL DEFAULT '',
          `demo_url` VARCHAR(255) NOT NULL DEFAULT '',
          `github_url` VARCHAR(255) NOT NULL DEFAULT '',
          `is_featured` TINYINT(1) NOT NULL DEFAULT 1,
          `sort_order` INT NOT NULL DEFAULT 0,
          `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `testimonials` (
          `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          `client_name` VARCHAR(120) NOT NULL,
          `client_role` VARCHAR(160) NOT NULL,
          `initials` VARCHAR(4) NOT NULL,
          `avatar_style` VARCHAR(30) NOT NULL DEFAULT 'default',
          `rating` TINYINT UNSIGNED NOT NULL DEFAULT 5,
          `quote` TEXT NOT NULL,
          `sort_order` INT NOT NULL DEFAULT 0,
          `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ");

    $actions = [];

    // 4. Seed akun admin pertama jika tabel users kosong
    $userCount = (int) $pdo->query('SELECT COUNT(*) FROM `users`')->fetchColumn();
    if ($userCount === 0) {
        if (PHP_SAPI === 'cli') {
            $adminEmail = strtolower(trim($argv[1] ?? getenv('ADMIN_EMAIL') ?: ''));
            $adminPass  = (string) ($argv[2] ?? getenv('ADMIN_PASSWORD') ?: '');
            $adminName  = trim($argv[3] ?? 'Agung Wibisono');
        } else {
            $body = readJsonBody();
            $adminEmail = strtolower(trim((string) ($body['email'] ?? getenv('ADMIN_EMAIL') ?: '')));
            $adminPass  = (string) ($body['password'] ?? getenv('ADMIN_PASSWORD') ?: '');
            $adminName  = cleanText($body['name'] ?? 'Agung Wibisono', 120);
        }

        if ($adminEmail === '' || !filter_var($adminEmail, FILTER_VALIDATE_EMAIL) || strlen($adminPass) < 8) {
            jsonResponse([
                'ok'      => false,
                'error'   => 'Akun admin belum ada. Kirim email valid & password (min 8 karakter) via POST JSON atau CLI.',
                'example' => 'php api/install.php email@domain.com PasswordKuat123!',
            ], 400);
        }

        $stmt = $pdo->prepare('INSERT INTO `users` (`email`, `password_hash`, `name`) VALUES (?, ?, ?)');
        $stmt->execute([
            $adminEmail,
            password_hash($adminPass, PASSWORD_DEFAULT),
            $adminName ?: 'Admin',
        ]);
        $actions[] = "Akun admin dibuat: {$adminEmail}";
    }

    // 5. Seed profile jika kosong
    $profileCount = (int) $pdo->query('SELECT COUNT(*) FROM `profile`')->fetchColumn();
    if ($profileCount === 0) {
        $stmt = $pdo->prepare('
            INSERT INTO `profile`
            (`id`, `full_name`, `role`, `hero_badge`, `hero_desc`, `hero_image`, `about_title`, `about_text`, `about_image`, `location`, `experience`, `email`, `whatsapp`, `github_url`, `linkedin_url`, `instagram_url`, `youtube_url`, `cv_url`)
            VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            'Agung Wibisono',
            'Web Developer',
            "Hello, I'm",
            'I build modern, fast, and responsive websites that help businesses grow and make an impact.',
            'assets/hero-portrait.png',
            'Passionate Web Developer & Tech Enthusiast',
            'Saya adalah seorang pengembang web yang bersemangat dalam mempelajari teknologi baru, membangun solusi digital yang inovatif, dan terus berkembang di dunia teknologi.',
            'assets/workspace.jpg',
            'Jakarta, Indonesia',
            '2+ Years Experience',
            'ujangggg27@gmail.com',
            '085706072663',
            'https://github.com/qsampurna5-creator',
            'https://linkedin.com',
            'https://instagram.com/qgung_w',
            'https://youtube.com',
            'assets/CV-Agung-Wibisono.pdf',
        ]);
        $actions[] = 'Profil awal ditambahkan.';
    }

    // 6. Seed skills jika kosong
    $skillCount = (int) $pdo->query('SELECT COUNT(*) FROM `skills`')->fetchColumn();
    if ($skillCount === 0) {
        $seedSkills = [
            ['HTML5', 'html5', '', 1],
            ['CSS3', 'css3', '', 2],
            ['JavaScript', 'javascript', '', 3],
            ['React', 'react', '', 4],
            ['Next.js', 'nextjs', '', 5],
            ['Tailwind CSS', 'tailwind', '', 6],
        ];
        $stmt = $pdo->prepare('INSERT INTO `skills` (`name`, `icon_key`, `level`, `sort_order`) VALUES (?, ?, ?, ?)');
        foreach ($seedSkills as $s) {
            $stmt->execute($s);
        }
        $actions[] = '6 skills awal ditambahkan.';
    }

    // 7. Seed projects jika kosong
    $projectCount = (int) $pdo->query('SELECT COUNT(*) FROM `projects`')->fetchColumn();
    if ($projectCount === 0) {
        $seedProjects = [
            [
                'Business Dashboard Web App',
                'Web App',
                'Aplikasi dashboard analitik SaaS modern untuk memantau KPI bisnis, arus pendapatan, statistik pengguna, dan laporan real-time dengan tampilan bersih serta responsif.',
                'assets/project-dashboard.svg',
                'React, Next.js, Tailwind CSS, Chart.js',
                '',
                '',
                1,
                1,
            ],
            [
                'E-Commerce Website',
                'E-Commerce',
                'Platform toko online dengan katalog produk interaktif, keranjang belanja cepat, filter kategori, dan alur checkout yang dioptimalkan untuk perangkat mobile.',
                'assets/project-ecommerce.svg',
                'Next.js, Tailwind CSS, Stripe, REST API',
                '',
                '',
                1,
                2,
            ],
            [
                'Portfolio Website',
                'Website',
                'Website portofolio personal bertema dark mode futuristik dengan tipografi tegas, efek glassmorphism, animasi halus, serta performa skor Lighthouse optimal.',
                'assets/project-portfolio.svg',
                'HTML5, CSS3, JavaScript, Responsive UI',
                'https://qsampurna5-creator.github.io/my-portfolio/',
                'https://github.com/qsampurna5-creator/my-portfolio',
                1,
                3,
            ],
        ];
        $stmt = $pdo->prepare('
            INSERT INTO `projects`
            (`title`, `category`, `description`, `image_url`, `tags`, `demo_url`, `github_url`, `is_featured`, `sort_order`)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        foreach ($seedProjects as $p) {
            $stmt->execute($p);
        }
        $actions[] = '3 proyek awal ditambahkan.';
    }

    // 8. Seed testimonials jika kosong
    $testiCount = (int) $pdo->query('SELECT COUNT(*) FROM `testimonials`')->fetchColumn();
    if ($testiCount === 0) {
        $seedTestis = [
            [
                'Budi Pratama',
                'Product Manager, Nusantara Tech',
                'BP',
                'default',
                5,
                'Agung membangun dashboard bisnis kami dengan cepat, rapi, dan responsif. Performa aplikasi meningkat drastis dan tim kami sangat puas.',
                1,
            ],
            [
                'Siti Rahmawati',
                'Founder, Loka Store ID',
                'SR',
                'cyan',
                5,
                'Website e-commerce yang dikerjakan sangat modern dan mobile-friendly. Sejak peluncuran ulang, konversi penjualan online kami naik signifikan.',
                2,
            ],
            [
                'Agung Wibisono',
                'Creative Director, Studio Karsa',
                'AW',
                'violet',
                5,
                'Komunikasi sangat jelas, perhatian terhadap detail UI/UX luar biasa, dan selalu tepat waktu dalam setiap milestone proyek.',
                3,
            ],
        ];
        $stmt = $pdo->prepare('
            INSERT INTO `testimonials`
            (`client_name`, `client_role`, `initials`, `avatar_style`, `rating`, `quote`, `sort_order`)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ');
        foreach ($seedTestis as $t) {
            $stmt->execute($t);
        }
        $actions[] = '3 testimoni awal ditambahkan.';
    }

    if (empty($actions)) {
        $actions[] = 'Database sudah terpasang sebelumnya — tidak ada data yang ditimpa.';
    }

    jsonResponse([
        'ok'       => true,
        'database' => DB_NAME,
        'actions'  => $actions,
    ]);
} catch (Throwable $e) {
    jsonResponse([
        'ok'    => false,
        'error' => 'Gagal instalasi database: ' . $e->getMessage(),
    ], 500);
}
