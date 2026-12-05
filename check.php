<?php
/* Setup check: open http://localhost/pulseai/check.php. Delete this file before putting the site online. */
require_once __DIR__ . '/ca.php';
if (!preg_match('/^(127\.|::1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/', $_SERVER['REMOTE_ADDR'])) { http_response_code(403); exit('Local access only.'); }
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['key'])) {
  $k = trim($_POST['key']);
  if (preg_match('/^[A-Za-z0-9_.\-]{10,300}$/', $k)) {
    $cur = require __DIR__ . '/config.php';
    file_put_contents(__DIR__ . '/config.local.php', "<?php\nreturn [\n  'llm_api_key' => '$k',\n  'llm_api_url' => '" . addslashes($cur['llm_api_url']) . "',\n  'llm_model'   => '" . addslashes($cur['llm_model']) . "',\n];\n");
    if (function_exists('opcache_invalidate')) opcache_invalidate(__DIR__ . '/config.local.php', true);
    header('Location: check.php'); exit;
  }
  $err = 'That does not look like an API key. Copy it again without spaces or quotes.';
}
$C = require __DIR__ . '/config.php';
$rows = [];
function chk(&$rows, $n, $ok, $d = '') { $rows[] = [$n, $ok, $d]; }
chk($rows, 'PHP 8 or newer', PHP_VERSION_ID >= 80000, PHP_VERSION);
chk($rows, 'cURL extension', extension_loaded('curl'), 'If missing, enable extension=curl in php.ini');
chk($rows, 'mbstring extension', extension_loaded('mbstring'), 'If missing, enable extension=mbstring in php.ini');
chk($rows, 'data/ folder is writable', is_dir(__DIR__ . '/data') && is_writable(__DIR__ . '/data'), '');
$key = $C['llm_api_key'];
chk($rows, 'API key is set', $key && $key !== 'PASTE_YOUR_API_KEY_HERE', 'Edit config.local.php and paste your key');
chk($rows, 'Endpoint and model', true, $C['llm_model'] . ' at ' . parse_url($C['llm_api_url'], PHP_URL_HOST));
$ca = ca_file();
chk($rows, 'SSL certificate file', (bool)$ca, $ca ?: 'Not found: HTTPS calls may fail');
if ($key && $key !== 'PASTE_YOUR_API_KEY_HERE' && extension_loaded('curl')) {
  $ch = curl_init($C['llm_api_url']);
  if ($ca) curl_setopt($ch, CURLOPT_CAINFO, $ca);
  curl_setopt_array($ch, [CURLOPT_POST => 1, CURLOPT_RETURNTRANSFER => 1, CURLOPT_TIMEOUT => 30,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Authorization: Bearer ' . $key],
    CURLOPT_POSTFIELDS => json_encode(['model' => $C['llm_model'], 'messages' => [['role' => 'user', 'content' => 'Say OK']]])]);
  $r = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); $j = json_decode((string)$r, true);
  $msg = $r === false ? curl_error($ch) : ($j['error']['message'] ?? ($j[0]['error']['message'] ?? ''));
  chk($rows, 'Live AI test', $code === 200, "HTTP $code " . $msg);
}
?><!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>PulseAI setup check</title><link rel="stylesheet" href="style.css"></head>
<body><div class="wrap" style="max-width:720px"><h1 style="font-size:32px;margin-top:30px">PulseAI setup check</h1>
<?php foreach ($rows as [$n, $ok, $d]): ?>
<div class="card" style="margin:10px 0"><b><?= $ok ? '✅' : '❌' ?> <?= htmlspecialchars($n) ?></b><p><?= htmlspecialchars($d) ?></p></div>
<?php endforeach; ?>
<form method="post" class="card" style="margin:10px 0"><b>Paste your API key</b><p>Saved to config.local.php on this PC only.</p>
<input class="in" name="key" placeholder="Paste your API key here" autocomplete="off" style="margin-top:8px"><?php if (!empty($err)): ?><div class="err"><?= htmlspecialchars($err) ?></div><?php endif; ?>
<button class="btn p" type="submit">Save key and test</button></form>
<p class="note">Everything green? Open <a href="./" style="color:var(--brand)">the app</a>.</p></div></body></html>
