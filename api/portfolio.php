<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    jsonResponse(['ok' => false, 'error' => 'Method tidak diizinkan.'], 405);
}

try {
    $pdo = getPdo(true);

    $profile = $pdo->query('SELECT * FROM `profile` WHERE `id` = 1')->fetch() ?: null;

    $skills = $pdo->query('
        SELECT `id`, `name`, `icon_key`, `level`, `sort_order`
        FROM `skills`
        ORDER BY `sort_order` ASC, `id` ASC
    ')->fetchAll();

    $projectsRaw = $pdo->query('
        SELECT `id`, `title`, `category`, `description`, `image_url`, `tags`, `demo_url`, `github_url`, `is_featured`, `sort_order`
        FROM `projects`
        ORDER BY `sort_order` ASC, `id` DESC
    ')->fetchAll();

    $projects = array_map(static function (array $p): array {
        $tags = array_values(array_filter(array_map('trim', explode(',', (string) $p['tags']))));
        return [
            'id'          => (string) $p['id'],
            'title'       => (string) $p['title'],
            'category'    => (string) $p['category'],
            'description' => (string) $p['description'],
            'image'       => (string) $p['image_url'],
            'tags'        => $tags,
            'demo_url'    => (string) $p['demo_url'],
            'github_url'  => (string) $p['github_url'],
            'is_featured' => ((int) $p['is_featured']) === 1,
            'sort_order'  => (int) $p['sort_order'],
        ];
    }, $projectsRaw);

    $testimonials = $pdo->query('
        SELECT `id`, `client_name`, `client_role`, `initials`, `avatar_style`, `rating`, `quote`, `sort_order`
        FROM `testimonials`
        ORDER BY `sort_order` ASC, `id` ASC
    ')->fetchAll();

    jsonResponse([
        'ok'           => true,
        'profile'      => $profile,
        'skills'       => $skills,
        'projects'     => $projects,
        'testimonials' => $testimonials,
    ]);
} catch (Throwable $e) {
    jsonResponse([
        'ok'    => false,
        'error' => 'Database belum siap. Jalankan api/install.php terlebih dahulu.',
    ], 503);
}
