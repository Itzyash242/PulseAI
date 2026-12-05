<?php $ip = gethostbyname(gethostname()); $dir = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/'); $url = "http://$ip$dir/"; ?>
<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Open PulseAI on your phone</title><link rel="stylesheet" href="style.css"></head>
<body><div class="wrap" style="max-width:600px;text-align:center;padding-top:60px">
<h1 style="font-size:32px">Open PulseAI on your phone</h1>
<p style="color:var(--muted)">Connect your phone to the same Wi-Fi as this PC, then type this address in Chrome:</p>
<p style="font-size:26px;font-weight:700;word-break:break-all"><?= htmlspecialchars($url) ?></p>
<p class="note">If it does not open, allow Apache in Windows Firewall when asked, or check the IP with <code>ipconfig</code>.</p>
</div></body></html>
