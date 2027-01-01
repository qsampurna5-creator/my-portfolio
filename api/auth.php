<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

startSecureSession();

$action = (string) ($_GET['action'] ?? 'me');
$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($action === 'me' && $method === 'GET') {
        if (!empty($_SESSION['user_id'])) {
            jsonResponse([
                'ok'            => true,
                'authenticated' => true,
                'csrf_token'    => $_SESSION['csrf_token'],
                'user'          => [
                    'id'    => (int) $_SESSION['user_id'],
                    'email' => (string) ($_SESSION['user_email'] ?? ''),
                    'name'  => (string) ($_SESSION['user_name'] ?? 'Admin'),
                ],
            ]);
        }
        jsonResponse([
            'ok'            => true,
            'authenticated' => false,
            'csrf_token'    => $_SESSION['csrf_token'],
        ]);
    }

    if ($action === 'login' && $method === 'POST') {
        $body = readJsonBody();
        $identifier = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');

        if ($identifier === '' || $password === '') {
            jsonResponse(['ok' => false, 'error' => 'Email/username dan password wajib diisi.'], 400);
        }

        // Basic session-based brute-force delay
        $failCount = (int) ($_SESSION['login_fails'] ?? 0);
        $lastFail = (int) ($_SESSION['login_last_fail'] ?? 0);
        if ($failCount >= 5 && (time() - $lastFail) < 60) {
            jsonResponse(['ok' => false, 'error' => 'Terlalu banyak percobaan gagal. Tunggu 1 menit lalu coba lagi.'], 429);
        }

        $pdo = getPdo(true);
        $stmt = $pdo->prepare('SELECT `id`, `email`, `password_hash`, `name` FROM `users` WHERE LOWER(`email`) = ? OR LOWER(`name`) = ? LIMIT 1');
        $stmt->execute([$identifier, $identifier]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, (string) $user['password_hash'])) {
            $_SESSION['login_fails'] = $failCount + 1;
            $_SESSION['login_last_fail'] = time();
            jsonResponse(['ok' => false, 'error' => 'Email atau password salah.'], 401);
        }

        session_regenerate_id(true);
        $_SESSION['login_fails'] = 0;
        $_SESSION['user_id'] = (int) $user['id'];
        $_SESSION['user_email'] = (string) $user['email'];
        $_SESSION['user_name'] = (string) $user['name'];
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

        jsonResponse([
            'ok'            => true,
            'authenticated' => true,
            'csrf_token'    => $_SESSION['csrf_token'],
            'user'          => [
                'id'    => (int) $user['id'],
                'email' => (string) $user['email'],
                'name'  => (string) $user['name'],
            ],
        ]);
    }

    if ($action === 'logout' && $method === 'POST') {
        requireCsrf();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], (bool) $params['secure'], (bool) $params['httponly']);
        }
        session_destroy();
        jsonResponse(['ok' => true]);
    }

    if ($action === 'change_account' && $method === 'POST') {
        $authUser = requireAuth();
        requireCsrf();

        $body = readJsonBody();
        $currentPass = (string) ($body['current_password'] ?? '');
        $newEmail = strtolower(trim((string) ($body['new_email'] ?? $authUser['email'])));
        $newName = cleanText($body['new_name'] ?? $authUser['name'], 120);
        $newPass = (string) ($body['new_password'] ?? '');

        if ($currentPass === '') {
            jsonResponse(['ok' => false, 'error' => 'Masukkan password saat ini untuk konfirmasi.'], 400);
        }
        if (!filter_var($newEmail, FILTER_VALIDATE_EMAIL)) {
            jsonResponse(['ok' => false, 'error' => 'Format email baru tidak valid.'], 400);
        }
        if ($newPass !== '' && strlen($newPass) < 8) {
            jsonResponse(['ok' => false, 'error' => 'Password baru minimal 8 karakter.'], 400);
        }

        $pdo = getPdo(true);
        $stmt = $pdo->prepare('SELECT `password_hash` FROM `users` WHERE `id` = ? LIMIT 1');
        $stmt->execute([$authUser['id']]);
        $row = $stmt->fetch();

        if (!$row || !password_verify($currentPass, (string) $row['password_hash'])) {
            jsonResponse(['ok' => false, 'error' => 'Password saat ini salah.'], 403);
        }

        if ($newPass !== '') {
            $upd = $pdo->prepare('UPDATE `users` SET `email` = ?, `name` = ?, `password_hash` = ? WHERE `id` = ?');
            $upd->execute([$newEmail, $newName ?: 'Admin', password_hash($newPass, PASSWORD_DEFAULT), $authUser['id']]);
        } else {
            $upd = $pdo->prepare('UPDATE `users` SET `email` = ?, `name` = ? WHERE `id` = ?');
            $upd->execute([$newEmail, $newName ?: 'Admin', $authUser['id']]);
        }

        $_SESSION['user_email'] = $newEmail;
        $_SESSION['user_name'] = $newName ?: 'Admin';

        jsonResponse([
            'ok'   => true,
            'user' => [
                'id'    => $authUser['id'],
                'email' => $newEmail,
                'name'  => $_SESSION['user_name'],
            ],
        ]);
    }

    jsonResponse(['ok' => false, 'error' => 'Endpoint auth tidak ditemukan.'], 404);
} catch (Throwable $e) {
    jsonResponse(['ok' => false, 'error' => 'Terjadi kesalahan server: ' . $e->getMessage()], 500);
}
