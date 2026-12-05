<?php
/* PulseAI API: auth, settings, chats and streamed AI replies (Server-Sent Events). */
$C = require __DIR__ . '/config.php';
$D = __DIR__ . '/data';
if (!is_dir($D)) mkdir($D, 0775, true);
if (!is_file("$D/.htaccess")) file_put_contents("$D/.htaccess", "Require all denied\n");
if (!is_file("$D/secret.key")) file_put_contents("$D/secret.key", bin2hex(random_bytes(32)));
$SECRET = trim(file_get_contents("$D/secret.key"));

const SYSTEM = <<<'T'
You are PulseAI, a helpful, accurate and friendly AI assistant. Give correct, clear, well-structured answers. Use short paragraphs, and fenced code blocks for code. If the user asks for an image, picture, logo, drawing or illustration, create it yourself as a detailed, colourful, attractive SVG (viewBox 0 0 512 512, no text unless requested, under 3500 characters) by outputting the complete raw <svg>...</svg> markup (use inline attributes only, no <style> tag or CSS classes, escape & as &amp;; the app displays it to the user as a picture automatically), then add one short sentence about it. Never explain the code and never say you cannot create images.
T;
const STYLE = ['concise' => ' Keep answers very short and to the point.', 'balanced' => '', 'detailed' => ' Give thorough, detailed explanations with examples.'];
const LANG = [
  'en' => ' Always reply in clear, professional English, even if the user writes in another language.',
  'gu' => ' Always reply in Gujarati (ગુજરાતી) using Gujarati script, even if the user writes in English. Keep code, URLs and technical terms in English.',
  'both' => ' Always reply in two parts: first the full answer in English under the bold heading **English**, then the same answer in Gujarati script under the bold heading **ગુજરાતી**. Put code blocks only in the English part.',
];
function quiz_prompt($l) {
  return 'You are a quiz generator. Using the conversation, write exactly 3 multiple-choice questions that test whether the learner understood the assistant\'s last answer. Reply with ONLY raw JSON, no markdown and no extra text, in this shape: {"q":[{"q":"question","o":["option A","option B","option C","option D"],"a":0,"w":"one-sentence explanation"}]}. a is the index (0-3) of the correct option. '
    . ($l === 'gu' ? 'Write all questions, options and explanations in Gujarati script.' : 'Write in clear English.');
}

function out($d, $c = 200) { http_response_code($c); header('Content-Type: application/json; charset=utf-8'); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function fail($c, $m) { out(['error' => $m], $c); }
function db_load() { $f = __DIR__ . '/data/db.json'; $d = is_file($f) ? json_decode(file_get_contents($f), true) : null; return $d ?: ['users' => [], 'chats' => []]; }
function db_save($d) { $f = __DIR__ . '/data/db.json'; file_put_contents("$f.tmp", json_encode($d, JSON_UNESCAPED_UNICODE), LOCK_EX); rename("$f.tmp", $f); }
function b64($s) { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function sign($id) { $p = b64(json_encode(['id' => $id, 'exp' => time() + 604800])); return $p . '.' . b64(hash_hmac('sha256', $p, $GLOBALS['SECRET'], true)); }
function auth() {
  $p = explode('.', $_SERVER['HTTP_X_AUTH_TOKEN'] ?? '');
  if (count($p) !== 2 || !hash_equals(b64(hash_hmac('sha256', $p[0], $GLOBALS['SECRET'], true)), $p[1])) fail(401, 'Please log in again.');
  $j = json_decode(base64_decode(strtr($p[0], '-_', '+/')), true);
  if (!$j || $j['exp'] < time()) fail(401, 'Please log in again.');
  $d = db_load();
  foreach ($d['users'] as $i => $u) if ($u['id'] === $j['id']) return [$d, $i];
  fail(401, 'Please log in again.');
}
function limit() {
  $f = __DIR__ . '/data/rate.json'; $now = time(); $ip = $_SERVER['REMOTE_ADDR'];
  $r = is_file($f) ? (json_decode(file_get_contents($f), true) ?: []) : [];
  $r[$ip] = array_values(array_filter($r[$ip] ?? [], fn($t) => $now - $t < 60));
  if (count($r[$ip]) >= 10) fail(429, 'Too many attempts. Please try again in a minute.');
  $r[$ip][] = $now; file_put_contents($f, json_encode($r), LOCK_EX);
}
function pub($u) { return ['id' => $u['id'], 'name' => $u['name'], 'email' => $u['email'], 'theme' => $u['theme'], 'style' => $u['style'], 'lang' => $u['lang'] ?? 'en']; }
function clean_name($n) { return is_string($n) ? mb_substr(trim($n), 0, 40) : ''; }
function valid_pw($p) { return is_string($p) && strlen($p) >= 8 && strlen($p) <= 100; }
function sse($a) { echo 'data: ' . json_encode($a, JSON_UNESCAPED_UNICODE) . "\n\n"; @ob_flush(); flush(); }

$route = trim($_GET['r'] ?? '', '/');
$method = $_SERVER['REQUEST_METHOD'];
$body = json_decode(file_get_contents('php://input'), true) ?: [];

switch ("$method $route") {
  case 'POST auth/signup':
    limit();
    $name = clean_name($body['name'] ?? ''); $email = strtolower(trim((string)($body['email'] ?? ''))); $pw = $body['password'] ?? '';
    if (!$name) fail(400, 'Please enter your name.');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 120) fail(400, 'Enter a valid email address.');
    if (!valid_pw($pw)) fail(400, 'Password must be at least 8 characters.');
    $d = db_load();
    foreach ($d['users'] as $u) if ($u['email'] === $email) fail(409, 'An account with this email already exists.');
    $u = ['id' => bin2hex(random_bytes(8)), 'name' => $name, 'email' => $email, 'hash' => password_hash($pw, PASSWORD_DEFAULT), 'theme' => 'system', 'style' => 'balanced', 'lang' => 'en'];
    $d['users'][] = $u; $d['chats'][$u['id']] = []; db_save($d);
    out(['token' => sign($u['id']), 'user' => pub($u)]);

  case 'POST auth/login':
    limit();
    $email = strtolower(trim((string)($body['email'] ?? '')));
    foreach (db_load()['users'] as $u)
      if ($u['email'] === $email && is_string($body['password'] ?? null) && password_verify($body['password'], $u['hash']))
        out(['token' => sign($u['id']), 'user' => pub($u)]);
    fail(401, 'Incorrect email or password.');

  case 'GET me':
    [$d, $i] = auth(); out(['user' => pub($d['users'][$i])]);

  case 'PATCH me':
    [$d, $i] = auth(); $u = &$d['users'][$i];
    if (isset($body['name'])) { $n = clean_name($body['name']); if (!$n) fail(400, 'Name cannot be empty.'); $u['name'] = $n; }
    if (isset($body['theme']) && in_array($body['theme'], ['system', 'light', 'dark'], true)) $u['theme'] = $body['theme'];
    if (isset($body['style']) && isset(STYLE[$body['style']])) $u['style'] = $body['style'];
    if (isset($body['lang']) && isset(LANG[$body['lang']])) $u['lang'] = $body['lang'];
    db_save($d); out(['user' => pub($u)]);

  case 'POST me/password':
    limit(); [$d, $i] = auth();
    if (!is_string($body['current'] ?? null) || !password_verify($body['current'], $d['users'][$i]['hash'])) fail(401, 'Current password is incorrect.');
    if (!valid_pw($body['next'] ?? null)) fail(400, 'New password must be at least 8 characters.');
    $d['users'][$i]['hash'] = password_hash($body['next'], PASSWORD_DEFAULT); db_save($d); out(['ok' => true]);

  case 'DELETE me':
    [$d, $i] = auth(); unset($d['chats'][$d['users'][$i]['id']]); array_splice($d['users'], $i, 1); db_save($d); out(['ok' => true]);

  case 'GET chats':
    [$d, $i] = auth(); out(['chats' => $d['chats'][$d['users'][$i]['id']] ?? []]);

  case 'PUT chats':
    [$d, $i] = auth(); $res = [];
    foreach (array_slice(is_array($body['chats'] ?? null) ? $body['chats'] : [], 0, 20) as $c) {
      $msgs = [];
      foreach (array_slice(is_array($c['msgs'] ?? null) ? $c['msgs'] : [], -100) as $m)
        if (is_array($m) && in_array($m['r'] ?? '', ['u', 'a'], true) && is_string($m['t'] ?? null)) $msgs[] = ['r' => $m['r'], 't' => mb_substr($m['t'], 0, 20000)];
      $res[] = ['title' => mb_substr((string)($c['title'] ?? 'New chat'), 0, 60), 'msgs' => $msgs];
    }
    $d['chats'][$d['users'][$i]['id']] = $res; db_save($d); out(['ok' => true]);

  case 'POST chat':
    [$d, $i] = auth(); $u = $d['users'][$i];
    $msgs = [];
    foreach (array_slice(is_array($body['messages'] ?? null) ? $body['messages'] : [], -20) as $m)
      if (is_array($m) && in_array($m['role'] ?? '', ['user', 'assistant'], true) && is_string($m['content'] ?? null)) $msgs[] = ['role' => $m['role'], 'content' => mb_substr($m['content'], 0, 8000)];
    if (!$msgs || end($msgs)['role'] !== 'user') fail(400, 'Invalid message.');
    $lang = $u['lang'] ?? 'en';
    $sys = ($body['mode'] ?? '') === 'quiz' ? quiz_prompt($lang) : SYSTEM . (STYLE[$u['style']] ?? '') . (LANG[$lang] ?? LANG['en']);
    set_time_limit(0); if (function_exists('apache_setenv')) @apache_setenv('no-gzip', '1'); ini_set('zlib.output_compression', '0'); while (ob_get_level()) ob_end_clean();
    header('Content-Type: text/event-stream'); header('Cache-Control: no-cache'); header('X-Accel-Buffering: no');
    if (!$C['llm_api_key'] || $C['llm_api_key'] === 'PASTE_YOUR_API_KEY_HERE') { sse(['error' => 'The AI key is missing. Open config.local.php and paste your API key.']); exit; }
    $buf = ''; $raw = '';
    $ch = curl_init($C['llm_api_url']);
    require_once __DIR__ . '/ca.php';
    if ($ca = ca_file()) curl_setopt($ch, CURLOPT_CAINFO, $ca);
    curl_setopt_array($ch, [
      CURLOPT_POST => true, CURLOPT_TIMEOUT => 120,
      CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Authorization: Bearer ' . $C['llm_api_key']],
      CURLOPT_POSTFIELDS => json_encode(['model' => $C['llm_model'], 'stream' => true, 'messages' => array_merge([['role' => 'system', 'content' => $sys]], $msgs)], JSON_UNESCAPED_UNICODE),
      CURLOPT_WRITEFUNCTION => function ($ch, $data) use (&$buf, &$raw) {
        if (strlen($raw) < 4000) $raw .= $data;
        $buf .= $data;
        while (($p = strpos($buf, "\n")) !== false) {
          $line = trim(substr($buf, 0, $p)); $buf = substr($buf, $p + 1);
          if (strpos($line, 'data:') !== 0) continue;
          $x = trim(substr($line, 5));
          if ($x === '' || $x === '[DONE]') continue;
          $t = json_decode($x, true)['choices'][0]['delta']['content'] ?? '';
          if ($t !== '') sse(['t' => $t]);
        }
        return strlen($data);
      },
    ]);
    $ok = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    if ($ok === false) sse(['error' => 'Could not reach the AI service: ' . curl_error($ch) . ' (Open check.php to find the cause.)']);
    elseif ($code !== 200) sse(['error' => 'The AI service returned an error (' . $code . '). ' . (json_decode($raw, true)['error']['message'] ?? '')]);
    else sse(['done' => 1]);
    exit;

  default: fail(404, 'Not found.');
}
