<?php
/* Finds the SSL certificate bundle that XAMPP ships, so HTTPS calls to the AI service work. */
function ca_file() {
  $c = [ini_get('curl.cainfo'), ini_get('openssl.cafile'),
    dirname(ini_get('extension_dir')) . '/extras/ssl/cacert.pem',
    dirname(PHP_BINARY) . '/extras/ssl/cacert.pem', dirname(PHP_BINARY) . '/curl-ca-bundle.crt',
    dirname(PHP_BINARY, 2) . '/php/extras/ssl/cacert.pem'];
  foreach ($c as $f) if ($f && is_file($f)) return $f;
  return null;
}
