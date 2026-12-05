<?php
// Defaults. Put your real key in config.local.php (it is git-ignored).
$defaults = [
  'llm_api_key' => '',
  'llm_api_url' => 'https://api.openai.com/v1/chat/completions',
  'llm_model'   => 'gpt-4o-mini',
];
$local = __DIR__ . '/config.local.php';
return array_merge($defaults, is_file($local) ? require $local : []);
