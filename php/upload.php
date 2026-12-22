<?php
// Fill in before copying to the server: Firebase console > Project settings > Project ID. Not a secret.
const FIREBASE_PROJECT_ID = '';
const FIRESTORE_URL = 'https://firestore.googleapis.com/v1';

/**
 * Status of reading the user's own `users/{uid}` document with their login token: 200 for a user of the application, 404 for
 * an account nobody gave access to, 401 for a forged or expired token, 0 without an answer. Firestore verifies the token, so
 * the uid read from it here needs no trust.
 */
function membershipStatus(string $token): int
{
    $payload = json_decode(base64_decode(strtr(explode('.', $token)[1] ?? '', '-_', '+/')), true);
    $uid = $payload['sub'] ?? null;
    if (!is_string($uid) || !preg_match('/^[A-Za-z0-9_-]{1,128}$/D', $uid) || !preg_match('/^[A-Za-z0-9._-]+$/D', $token)) {
        return 401;
    }
    $request = curl_init(FIRESTORE_URL . '/projects/' . FIREBASE_PROJECT_ID . '/databases/(default)/documents/users/' . $uid);
    curl_setopt_array($request, [
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $token],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 10,
    ]);
    return curl_exec($request) === false ? 0 : (int) curl_getinfo($request, CURLINFO_RESPONSE_CODE);
}

$allowedOrigins = [
    'https://www.zlecenia.developerweb.pl',
    'https://zlecenia.developerweb.pl',
    'http://localhost:4200',
    'http://127.0.0.1:4200',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Vary: Origin');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Dozwolona tylko metoda POST']);
    exit;
}

if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['error' => 'Błąd przesyłania pliku']);
    exit;
}

if (FIREBASE_PROJECT_ID === '' || !function_exists('curl_init')) {
    http_response_code(500);
    echo json_encode(['error' => 'Serwer plików nie jest skonfigurowany']);
    exit;
}

// Sent as a form field, because many servers do not pass the Authorization header to PHP.
$token  = $_POST['token'] ?? '';
$status = is_string($token) ? membershipStatus($token) : 401;
if ($status !== 200) {
    // 403 or 404 for everybody means a wrong FIREBASE_PROJECT_ID or Firestore rules.
    error_log('upload.php: file refused, Firestore status ' . $status);
    $isRefused = in_array($status, [401, 403, 404], true);
    http_response_code($isRefused ? 403 : 503);
    echo json_encode(['error' => $isRefused ? 'Brak dostępu. Zaloguj się ponownie' : 'Nie udało się sprawdzić dostępu. Spróbuj ponownie']);
    exit;
}

$allowedMimes = ['application/pdf', 'image/jpeg', 'image/png'];
$allowedExts  = ['pdf', 'jpg', 'jpeg', 'png'];

$file     = $_FILES['file'];
$mimeType = mime_content_type($file['tmp_name']);
$origExt  = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

if (!in_array($mimeType, $allowedMimes) || !in_array($origExt, $allowedExts)) {
    http_response_code(415);
    echo json_encode(['error' => 'Niedozwolony typ pliku. Akceptowane: PDF, JPG, PNG']);
    exit;
}

$uploadDir = __DIR__ . '/uploads/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$requestedName = is_string($_POST['filename'] ?? null) ? $_POST['filename'] : 'doc';
$baseName      = substr(preg_replace('/[^a-zA-Z0-9_\-]/', '_', $requestedName), 0, 100);
// The random part keeps files of the same carrier and day apart, and makes the address impossible to guess.
$filename  = $baseName . '_' . bin2hex(random_bytes(8)) . '.' . $origExt;
$destPath  = $uploadDir . $filename;

if (!move_uploaded_file($file['tmp_name'], $destPath)) {
    http_response_code(500);
    echo json_encode(['error' => 'Nie udało się zapisać pliku na serwerze']);
    exit;
}

$protocol  = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host      = $_SERVER['HTTP_HOST'];
$baseUrl   = $protocol . '://' . $host . rtrim(dirname($_SERVER['SCRIPT_NAME']), '/\\');
$fileUrl   = $baseUrl . '/uploads/' . $filename;

echo json_encode(['url' => $fileUrl]);
