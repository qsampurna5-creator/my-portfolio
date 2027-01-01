<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$authUser = requireAuth();
$method = $_SERVER['REQUEST_METHOD'];
$resource = (string) ($_GET['resource'] ?? '');

if ($method !== 'GET') {
    requireCsrf();
}

try {
    $pdo = getPdo(true);

    // ===== Upload Gambar / CV PDF =====
    if ($resource === 'upload' && $method === 'POST') {
        $kind = (string) ($_POST['kind'] ?? 'image');
        if (!in_array($kind, ['image', 'cv'], true)) {
            jsonResponse(['ok' => false, 'error' => 'Jenis upload tidak valid.'], 400);
        }
        if (empty($_FILES['file'])) {
            jsonResponse(['ok' => false, 'error' => 'Tidak ada file yang dipilih.'], 400);
        }
        $path = safeUploadFile($_FILES['file'], $kind);
        jsonResponse(['ok' => true, 'url' => $path]);
    }

    // ===== Profile & About Me =====
    if ($resource === 'profile') {
        if ($method === 'GET') {
            $profile = $pdo->query('SELECT * FROM `profile` WHERE `id` = 1')->fetch();
            jsonResponse(['ok' => true, 'profile' => $profile]);
        }
        if ($method === 'PUT' || $method === 'POST') {
            $b = readJsonBody();
            $fullName = cleanText($b['full_name'] ?? '', 120);
            $role = cleanText($b['role'] ?? '', 120);
            $email = cleanText($b['email'] ?? '', 190);
            if ($fullName === '' || $role === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                jsonResponse(['ok' => false, 'error' => 'Nama, Role, dan Email valid wajib diisi.'], 400);
            }
            $stmt = $pdo->prepare('
                UPDATE `profile` SET
                    `full_name` = ?, `role` = ?, `hero_badge` = ?, `hero_desc` = ?, `hero_image` = ?,
                    `about_title` = ?, `about_text` = ?, `about_image` = ?, `location` = ?, `experience` = ?,
                    `email` = ?, `whatsapp` = ?, `github_url` = ?, `linkedin_url` = ?, `instagram_url` = ?,
                    `youtube_url` = ?, `cv_url` = ?
                WHERE `id` = 1
            ');
            $stmt->execute([
                $fullName,
                $role,
                cleanText($b['hero_badge'] ?? "Hello, I'm", 80),
                cleanText($b['hero_desc'] ?? '', 600),
                cleanUrl((string) ($b['hero_image'] ?? 'assets/hero-portrait.png'), true) ?: 'assets/hero-portrait.png',
                cleanText($b['about_title'] ?? '', 180),
                cleanText($b['about_text'] ?? '', 1500),
                cleanUrl((string) ($b['about_image'] ?? 'assets/workspace.jpg'), true) ?: 'assets/workspace.jpg',
                cleanText($b['location'] ?? '', 120),
                cleanText($b['experience'] ?? '', 120),
                $email,
                cleanText($b['whatsapp'] ?? '', 40),
                cleanUrl((string) ($b['github_url'] ?? '')),
                cleanUrl((string) ($b['linkedin_url'] ?? '')),
                cleanUrl((string) ($b['instagram_url'] ?? '')),
                cleanUrl((string) ($b['youtube_url'] ?? '')),
                cleanUrl((string) ($b['cv_url'] ?? 'assets/CV-Agung-Wibisono.pdf'), true) ?: 'assets/CV-Agung-Wibisono.pdf',
            ]);
            jsonResponse(['ok' => true]);
        }
    }

    // ===== Projects CRUD =====
    if ($resource === 'projects') {
        if ($method === 'POST') {
            $b = readJsonBody();
            $title = cleanText($b['title'] ?? '', 160);
            $category = cleanText($b['category'] ?? 'Website', 60);
            $desc = cleanText($b['description'] ?? '', 2000);
            $image = cleanUrl((string) ($b['image_url'] ?? ''), true) ?: 'assets/project-portfolio.svg';
            if ($title === '' || $desc === '') {
                jsonResponse(['ok' => false, 'error' => 'Judul dan deskripsi proyek wajib diisi.'], 400);
            }
            $stmt = $pdo->prepare('
                INSERT INTO `projects` (`title`, `category`, `description`, `image_url`, `tags`, `demo_url`, `github_url`, `is_featured`, `sort_order`)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ');
            $stmt->execute([
                $title,
                $category,
                $desc,
                $image,
                cleanText($b['tags'] ?? '', 255),
                cleanUrl((string) ($b['demo_url'] ?? '')),
                cleanUrl((string) ($b['github_url'] ?? '')),
                !empty($b['is_featured']) ? 1 : 0,
                (int) ($b['sort_order'] ?? 0),
            ]);
            jsonResponse(['ok' => true, 'id' => (int) $pdo->lastInsertId()], 201);
        }

        if ($method === 'PUT') {
            $b = readJsonBody();
            $id = (int) ($b['id'] ?? 0);
            $title = cleanText($b['title'] ?? '', 160);
            $desc = cleanText($b['description'] ?? '', 2000);
            if ($id <= 0 || $title === '' || $desc === '') {
                jsonResponse(['ok' => false, 'error' => 'ID, judul, dan deskripsi proyek wajib diisi.'], 400);
            }
            $image = cleanUrl((string) ($b['image_url'] ?? ''), true) ?: 'assets/project-portfolio.svg';
            $stmt = $pdo->prepare('
                UPDATE `projects` SET
                    `title` = ?, `category` = ?, `description` = ?, `image_url` = ?,
                    `tags` = ?, `demo_url` = ?, `github_url` = ?, `is_featured` = ?, `sort_order` = ?
                WHERE `id` = ?
            ');
            $stmt->execute([
                $title,
                cleanText($b['category'] ?? 'Website', 60),
                $desc,
                $image,
                cleanText($b['tags'] ?? '', 255),
                cleanUrl((string) ($b['demo_url'] ?? '')),
                cleanUrl((string) ($b['github_url'] ?? '')),
                !empty($b['is_featured']) ? 1 : 0,
                (int) ($b['sort_order'] ?? 0),
                $id,
            ]);
            jsonResponse(['ok' => true]);
        }

        if ($method === 'DELETE') {
            $id = (int) ($_GET['id'] ?? (readJsonBody()['id'] ?? 0));
            if ($id <= 0) {
                jsonResponse(['ok' => false, 'error' => 'ID proyek tidak valid.'], 400);
            }
            $stmt = $pdo->prepare('DELETE FROM `projects` WHERE `id` = ?');
            $stmt->execute([$id]);
            jsonResponse(['ok' => true]);
        }
    }

    // ===== Skills CRUD =====
    if ($resource === 'skills') {
        $allowedIcons = [
            'html5', 'css3', 'javascript', 'typescript', 'react', 'nextjs', 'tailwind',
            'php', 'mysql', 'laravel', 'nodejs', 'python', 'kotlin', 'android',
            'flutter', 'git', 'figma', 'bootstrap', 'wordpress', 'code'
        ];
        if ($method === 'POST') {
            $b = readJsonBody();
            $name = cleanText($b['name'] ?? '', 80);
            $icon = (string) ($b['icon_key'] ?? 'code');
            if (!in_array($icon, $allowedIcons, true)) {
                $icon = 'code';
            }
            if ($name === '') {
                jsonResponse(['ok' => false, 'error' => 'Nama skill wajib diisi.'], 400);
            }
            $stmt = $pdo->prepare('INSERT INTO `skills` (`name`, `icon_key`, `level`, `sort_order`) VALUES (?, ?, ?, ?)');
            $stmt->execute([$name, $icon, cleanText($b['level'] ?? '', 40), (int) ($b['sort_order'] ?? 0)]);
            jsonResponse(['ok' => true, 'id' => (int) $pdo->lastInsertId()], 201);
        }

        if ($method === 'PUT') {
            $b = readJsonBody();
            $id = (int) ($b['id'] ?? 0);
            $name = cleanText($b['name'] ?? '', 80);
            $icon = (string) ($b['icon_key'] ?? 'code');
            if (!in_array($icon, $allowedIcons, true)) {
                $icon = 'code';
            }
            if ($id <= 0 || $name === '') {
                jsonResponse(['ok' => false, 'error' => 'ID dan nama skill wajib diisi.'], 400);
            }
            $stmt = $pdo->prepare('UPDATE `skills` SET `name` = ?, `icon_key` = ?, `level` = ?, `sort_order` = ? WHERE `id` = ?');
            $stmt->execute([$name, $icon, cleanText($b['level'] ?? '', 40), (int) ($b['sort_order'] ?? 0), $id]);
            jsonResponse(['ok' => true]);
        }

        if ($method === 'DELETE') {
            $id = (int) ($_GET['id'] ?? (readJsonBody()['id'] ?? 0));
            if ($id <= 0) {
                jsonResponse(['ok' => false, 'error' => 'ID skill tidak valid.'], 400);
            }
            $stmt = $pdo->prepare('DELETE FROM `skills` WHERE `id` = ?');
            $stmt->execute([$id]);
            jsonResponse(['ok' => true]);
        }
    }

    // ===== Testimonials CRUD =====
    if ($resource === 'testimonials') {
        $allowedAvatars = ['default', 'cyan', 'violet'];
        if ($method === 'POST') {
            $b = readJsonBody();
            $client = cleanText($b['client_name'] ?? '', 120);
            $quote = cleanText($b['quote'] ?? '', 1000);
            if ($client === '' || $quote === '') {
                jsonResponse(['ok' => false, 'error' => 'Nama klien dan kutipan wajib diisi.'], 400);
            }
            $initials = strtoupper(cleanText($b['initials'] ?? '', 4));
            if ($initials === '') {
                $parts = preg_split('/\s+/', $client) ?: [];
                $initials = strtoupper(substr($parts[0] ?? 'C', 0, 1) . substr($parts[1] ?? '', 0, 1));
            }
            $style = (string) ($b['avatar_style'] ?? 'default');
            if (!in_array($style, $allowedAvatars, true)) {
                $style = 'default';
            }
            $rating = max(1, min(5, (int) ($b['rating'] ?? 5)));
            $stmt = $pdo->prepare('
                INSERT INTO `testimonials` (`client_name`, `client_role`, `initials`, `avatar_style`, `rating`, `quote`, `sort_order`)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ');
            $stmt->execute([$client, cleanText($b['client_role'] ?? '', 160), $initials, $style, $rating, $quote, (int) ($b['sort_order'] ?? 0)]);
            jsonResponse(['ok' => true, 'id' => (int) $pdo->lastInsertId()], 201);
        }

        if ($method === 'PUT') {
            $b = readJsonBody();
            $id = (int) ($b['id'] ?? 0);
            $client = cleanText($b['client_name'] ?? '', 120);
            $quote = cleanText($b['quote'] ?? '', 1000);
            if ($id <= 0 || $client === '' || $quote === '') {
                jsonResponse(['ok' => false, 'error' => 'ID, nama klien, dan kutipan wajib diisi.'], 400);
            }
            $initials = strtoupper(cleanText($b['initials'] ?? '', 4));
            if ($initials === '') {
                $parts = preg_split('/\s+/', $client) ?: [];
                $initials = strtoupper(substr($parts[0] ?? 'C', 0, 1) . substr($parts[1] ?? '', 0, 1));
            }
            $style = (string) ($b['avatar_style'] ?? 'default');
            if (!in_array($style, $allowedAvatars, true)) {
                $style = 'default';
            }
            $rating = max(1, min(5, (int) ($b['rating'] ?? 5)));
            $stmt = $pdo->prepare('
                UPDATE `testimonials` SET
                    `client_name` = ?, `client_role` = ?, `initials` = ?, `avatar_style` = ?,
                    `rating` = ?, `quote` = ?, `sort_order` = ?
                WHERE `id` = ?
            ');
            $stmt->execute([$client, cleanText($b['client_role'] ?? '', 160), $initials, $style, $rating, $quote, (int) ($b['sort_order'] ?? 0), $id]);
            jsonResponse(['ok' => true]);
        }

        if ($method === 'DELETE') {
            $id = (int) ($_GET['id'] ?? (readJsonBody()['id'] ?? 0));
            if ($id <= 0) {
                jsonResponse(['ok' => false, 'error' => 'ID testimoni tidak valid.'], 400);
            }
            $stmt = $pdo->prepare('DELETE FROM `testimonials` WHERE `id` = ?');
            $stmt->execute([$id]);
            jsonResponse(['ok' => true]);
        }
    }

    jsonResponse(['ok' => false, 'error' => 'Resource atau method tidak valid.'], 404);
} catch (Throwable $e) {
    jsonResponse(['ok' => false, 'error' => 'Gagal memproses data: ' . $e->getMessage()], 500);
}
