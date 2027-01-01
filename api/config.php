<?php
declare(strict_types=1);

// ==========================================================
// Konfigurasi Database MySQL
// Default XAMPP lokal: host=127.0.0.1, user=root, pass=""
// Saat upload ke hosting (mis. InfinityFree), sesuaikan nilai
// di bawah atau gunakan environment variable DB_HOST/DB_NAME/
// DB_USER/DB_PASS.
// ==========================================================
// Jika file api/config.local.php ada, otomatis dipakai (aman, di-ignore Git).
if (file_exists(__DIR__ . '/config.local.php')) {
    require_once __DIR__ . '/config.local.php';
}

if (!defined('DB_HOST')) define('DB_HOST', getenv('DB_HOST') ?: '127.0.0.1');
if (!defined('DB_PORT')) define('DB_PORT', getenv('DB_PORT') ?: '3306');
if (!defined('DB_NAME')) define('DB_NAME', getenv('DB_NAME') ?: 'portofolio_db');
if (!defined('DB_USER')) define('DB_USER', getenv('DB_USER') ?: 'root');
if (!defined('DB_PASS')) define('DB_PASS', getenv('DB_PASS') !== false ? getenv('DB_PASS') : '');

// Security headers for API responses
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: strict-origin-when-cross-origin');

function startSecureSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $isHttps = (
        (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ||
        (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
    );
    session_name('PORTFOLIO_ADM_SID');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
}

function getPdo(bool $withDb = true): PDO
{
    static $pdo = null;
    if ($withDb && $pdo instanceof PDO) {
        return $pdo;
    }
    $dsn = $withDb
        ? sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', DB_HOST, DB_PORT, DB_NAME)
        : sprintf('mysql:host=%s;port=%s;charset=utf8mb4', DB_HOST, DB_PORT);
    $instance = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
    if ($withDb) {
        $pdo = $instance;
    }
    return $instance;
}

function jsonResponse(array $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        jsonResponse(['ok' => false, 'error' => 'Format JSON tidak valid.'], 400);
    }
    return $decoded;
}

function requireAuth(): array
{
    startSecureSession();
    if (empty($_SESSION['user_id'])) {
        jsonResponse(['ok' => false, 'error' => 'Silakan login terlebih dahulu.'], 401);
    }
    return [
        'id'    => (int) $_SESSION['user_id'],
        'email' => (string) ($_SESSION['user_email'] ?? ''),
        'name'  => (string) ($_SESSION['user_name'] ?? 'Admin'),
    ];
}

function requireCsrf(): void
{
    startSecureSession();
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrf_token'] ?? '');
    $expected = $_SESSION['csrf_token'] ?? '';
    if ($expected === '' || !is_string($sent) || !hash_equals($expected, $sent)) {
        jsonResponse(['ok' => false, 'error' => 'Token keamanan (CSRF) tidak valid. Muat ulang halaman.'], 403);
    }
}

function cleanUrl(string $url, bool $allowRelative = false): string
{
    $url = trim($url);
    if ($url === '') {
        return '';
    }
    if ($allowRelative && preg_match('#^(assets|uploads)/[A-Za-z0-9._/-]+$#', $url) && !str_contains($url, '..')) {
        return $url;
    }
    if (preg_match('#^https?://#i', $url) || preg_match('#^mailto:#i', $url)) {
        return $url;
    }
    return '';
}

function cleanText(mixed $value, int $maxLen = 255): string
{
    $str = trim((string) ($value ?? ''));
    if (function_exists('mb_substr')) {
        return mb_substr($str, 0, $maxLen, 'UTF-8');
    }
    return substr($str, 0, $maxLen);
}

function projectRootDir(): string
{
    return dirname(__DIR__);
}

function safeUploadFile(array $file, string $kind): string
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        $code = (int) ($file['error'] ?? -1);
        jsonResponse(['ok' => false, 'error' => "Upload gagal (kode error: {$code})."], 400);
    }

    $maxSize = $kind === 'cv' ? 5 * 1024 * 1024 : 4 * 1024 * 1024;
    if (($file['size'] ?? 0) <= 0 || $file['size'] > $maxSize) {
        $mb = $kind === 'cv' ? '5 MB' : '4 MB';
        jsonResponse(['ok' => false, 'error' => "Ukuran file maksimal {$mb}."], 400);
    }

    $origName = (string) ($file['name'] ?? '');
    $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
    $tmpPath = (string) ($file['tmp_name'] ?? '');

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($tmpPath) ?: '';

    if ($kind === 'cv') {
        if ($ext !== 'pdf' || !in_array($mime, ['application/pdf', 'application/x-pdf'], true)) {
            jsonResponse(['ok' => false, 'error' => 'File CV harus berformat PDF.'], 400);
        }
        $targetExt = 'pdf';
        $prefix = 'cv';
    } else {
        $allowed = [
            'jpg'  => ['image/jpeg'],
            'jpeg' => ['image/jpeg'],
            'png'  => ['image/png'],
            'webp' => ['image/webp'],
            'gif'  => ['image/gif'],
        ];
        if (!isset($allowed[$ext]) || !in_array($mime, $allowed[$ext], true)) {
            jsonResponse(['ok' => false, 'error' => 'Gambar harus berformat JPG, PNG, WebP, atau GIF.'], 400);
        }
        $targetExt = $ext === 'jpeg' ? 'jpg' : $ext;
        $prefix = 'img';
    }

    $uploadDir = projectRootDir() . DIRECTORY_SEPARATOR . 'uploads';
    if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true)) {
        jsonResponse(['ok' => false, 'error' => 'Gagal membuat folder uploads/.'], 500);
    }

    $filename = sprintf('%s-%s-%s.%s', $prefix, date('YmdHis'), bin2hex(random_bytes(5)), $targetExt);
    $destPath = $uploadDir . DIRECTORY_SEPARATOR . $filename;

    if (!move_uploaded_file($tmpPath, $destPath)) {
        jsonResponse(['ok' => false, 'error' => 'Gagal menyimpan file upload.'], 500);
    }

    return 'uploads/' . $filename;
}
